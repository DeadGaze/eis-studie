import { RT_WINDOW_MIN_MS, RT_WINDOW_MAX_MS, RT_BASIS, FPS } from '../config.js';
import { isOnFrameBoundary } from './frames.js';

// Trial scoring (SPEC §5). Pure functions, no DOM.

/** Round to 0.001 ms (removes float noise such as 149.9999999). */
export function roundMs(x) {
  const r = Math.round(x * 1000) / 1000;
  return r === 0 ? 0 : r; // normalise -0
}

/**
 * Frame timestamps arrive rounded to 6 decimals: event_time_s in clips.csv
 * and mediaTime from Chrome (off by up to 1/3 µs from k/60). Restore the
 * exact k/60 so frame-based reaction times are exact. Values not on a frame
 * boundary (e.g. interpolated times) are returned unchanged.
 */
export function exactFrameTime(t, fps = FPS) {
  return isOnFrameBoundary(t, fps) ? Math.round(t * fps) / fps : t;
}

/** (keyVideoTimeS - eventTimeS) in ms, rounded; null if either is missing. */
export function reactionTimeMs(keyVideoTimeS, eventTimeS) {
  if (keyVideoTimeS === null || keyVideoTimeS === undefined) return null;
  if (eventTimeS === null || eventTimeS === undefined) return null;
  return roundMs((exactFrameTime(keyVideoTimeS) - exactFrameTime(eventTimeS)) * 1000);
}

/**
 * Video time at a key press from the list of presented frames.
 *
 * frames: [{presentationTime, mediaTime}] from requestVideoFrameCallback,
 * presentationTime on the same clock as event.timeStamp.
 *
 * - keyVideoTimeS: mediaTime of the last frame presented at or before keyTs
 * - keyVideoTimeInterpS: that plus the time since its presentation, capped
 *   at the mediaTime of the next presented frame (protects against stalls)
 *
 * @returns {{keyVideoTimeS: number, keyVideoTimeInterpS: number,
 *   presentationTime: number, capped: boolean} | null}  null if no frame
 *   had been presented yet.
 */
export function videoTimeAtKey(frames, keyTs) {
  let shown = null;
  let next = null;
  for (const f of frames) {
    if (f.presentationTime <= keyTs) {
      if (!shown || f.presentationTime >= shown.presentationTime) shown = f;
    } else if (!next || f.presentationTime < next.presentationTime) {
      next = f;
    }
  }
  if (!shown) return null;

  let interp = shown.mediaTime + (keyTs - shown.presentationTime) / 1000;
  let capped = false;
  if (next && interp > next.mediaTime) {
    interp = next.mediaTime;
    capped = true;
  }
  return {
    keyVideoTimeS: shown.mediaTime,
    keyVideoTimeInterpS: interp,
    presentationTime: shown.presentationTime,
    capped,
  };
}

/**
 * Hit / false alarm / miss for the first press (SPEC §5). Mutually exclusive.
 * Window limits are inclusive.
 */
export function classify({
  tp, pressed, rtMs, minMs = RT_WINDOW_MIN_MS, maxMs = RT_WINDOW_MAX_MS,
}) {
  if (!tp) return { gueltig: 0, fehlalarm: pressed ? 1 : 0, verpasst: 0 };
  if (!pressed) return { gueltig: 0, fehlalarm: 0, verpasst: 1 };
  if (rtMs < minMs) return { gueltig: 0, fehlalarm: 1, verpasst: 0 };
  if (rtMs <= maxMs) return { gueltig: 1, fehlalarm: 0, verpasst: 0 };
  return { gueltig: 0, fehlalarm: 0, verpasst: 1 };
}

/**
 * Score one trial. Field names match the trials CSV (SPEC §7).
 *
 * @param {object} p
 * @param {0|1} p.tp
 * @param {number|null} p.eventTimeS
 * @param {{keyPerfMs: number, currentTimeS: number}|null} p.firstPress
 *        event.timeStamp and video.currentTime captured in the key handler
 * @param {number} p.nPresses
 * @param {Array<{presentationTime: number, mediaTime: number}>} p.frames
 * @param {boolean} [p.focusLost]
 * @param {boolean} [p.fullscreenLeft]
 * @param {'frame'|'interp'} [p.rtBasis]
 */
export function scoreTrial({
  tp, eventTimeS, firstPress, nPresses, frames,
  focusLost = false, fullscreenLeft = false, rtBasis = RT_BASIS,
  minMs = RT_WINDOW_MIN_MS, maxMs = RT_WINDOW_MAX_MS,
}) {
  if (rtBasis !== 'frame' && rtBasis !== 'interp') {
    throw new RangeError(`rtBasis must be 'frame' or 'interp', got ${rtBasis}`);
  }
  const pressed = firstPress !== null && firstPress !== undefined;

  let keyVideoTimeS = null;
  let keyVideoTimeInterpS = null;
  let timingSource = '';
  if (pressed) {
    const at = videoTimeAtKey(frames, firstPress.keyPerfMs);
    if (at) {
      keyVideoTimeS = at.keyVideoTimeS;
      keyVideoTimeInterpS = at.keyVideoTimeInterpS;
      timingSource = 'rvfc';
    } else {
      keyVideoTimeS = firstPress.currentTimeS;
      timingSource = 'currenttime';
    }
  }

  const rtMs = tp ? reactionTimeMs(keyVideoTimeS, eventTimeS) : null;
  const rtInterpMs = tp ? reactionTimeMs(keyVideoTimeInterpS, eventTimeS) : null;

  // Fall back to the frame value when no interpolated value exists.
  const basisUsed = rtBasis === 'interp' && rtInterpMs !== null ? 'interp' : 'frame';
  const rtForClass = basisUsed === 'interp' ? rtInterpMs : rtMs;
  const outcome = classify({ tp, pressed, rtMs: rtForClass, minMs, maxMs });

  return {
    taste_gedrueckt: pressed ? 1 : 0,
    key_video_time_s: keyVideoTimeS,
    key_video_time_interp_s: keyVideoTimeInterpS,
    key_perf_ms: pressed ? roundMs(firstPress.keyPerfMs) : null,
    rt_ms: rtMs,
    rt_interp_ms: rtInterpMs,
    rt_basis: basisUsed,
    ...outcome,
    // Early first press on a TP clip (a false alarm that is not on a catch clip).
    vorzeitig: tp && outcome.fehlalarm ? 1 : 0,
    n_tastendruecke: nPresses,
    fokus_verloren: focusLost ? 1 : 0,
    vollbild_verlassen: fullscreenLeft ? 1 : 0,
    clip_ok: focusLost || fullscreenLeft ? 0 : 1,
    timing_source: timingSource,
  };
}
