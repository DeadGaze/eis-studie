// Play one clip and record the response (SPEC §5). DOM and timing only;
// scoring is done by the pure scoreTrial in src/logic/scoring.js.
import { RT_BASIS } from '../config.js';
import { playbackQuality } from '../logic/playback-quality.js';
import { scoreTrial, videoTimeAtKey } from '../logic/scoring.js';
import { playAfterCountdown } from '../logic/countdown.js';
import { trackFrames } from './frame-tracker.js';
import { hasVideoFrameCallback } from './capabilities.js';

function once(target, type) {
  return new Promise((resolve) => target.addEventListener(type, resolve, { once: true }));
}

async function prepare(video, src) {
  video.muted = true;
  video.playsInline = true;
  video.controls = false;
  video.preload = 'auto';
  if (video.getAttribute('src') !== src) {
    const loaded = once(video, 'loadeddata');
    video.src = src;
    await loaded;
  }
  if (video.currentTime !== 0) {
    const seeked = once(video, 'seeked');
    video.currentTime = 0;
    await seeked;
  }
}

/** If no frame callback arrives for the paused first frame, go on after this long. */
const FIRST_FRAME_TIMEOUT_MS = 1500;

/**
 * Show frame 0 of the paused clip: load it (loadeddata) and wait for the first
 * requestVideoFrameCallback, i.e. until the frame is really on screen. The video
 * stays transparent until then, so the last frame of the previous clip never
 * shows. Returns 'rvfc', or 'timeout' if the callback did not come in time.
 */
export async function showFirstFrame(video, src) {
  video.style.opacity = '0'; // not visibility:hidden, that may stop frame callbacks
  let frameSeen;
  const frame = new Promise((resolve) => { frameSeen = resolve; });
  const handle = video.requestVideoFrameCallback(() => frameSeen('rvfc'));
  await prepare(video, src);
  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve('timeout'), FIRST_FRAME_TIMEOUT_MS); });
  const how = await Promise.race([frame, timeout]);
  clearTimeout(timer);
  if (how === 'timeout') video.cancelVideoFrameCallback?.(handle);
  video.style.opacity = '';
  return how;
}

/**
 * Play a clip from the start to its end and score the first Space press.
 *
 * With options.countdown the paused first frame is shown first, then the
 * countdown runs, then the clip plays. Space presses before play() are not
 * part of the response: they are only counted (raw.countdownPresses).
 *
 * @param {HTMLVideoElement} video
 * @param {object} options
 * @param {string} options.src  blob URL (preloaded)
 * @param {{tp: 0|1, event_time_s: number|null}} options.clip
 * @param {'frame'|'interp'} [options.rtBasis]
 * @param {() => void} [options.onStart]  called once playback has started
 * @param {{seconds: number, onTick?: (n: number) => void, onDone?: () => void}} [options.countdown]
 *   onTick(n) for 3, 2, 1; onDone() right before play() is called
 * @param {'rvfc'|'timeout'} [options.firstFrame]  with countdown: result of showFirstFrame
 *   if the caller already showed frame 0 (behind the announcement, SPEC §2); then it is not shown again
 * @param {number} [options.earlyPresses]  Space presses before this call (announcement), added to countdownPresses
 * @returns {Promise<{trial: object, raw: object}>}
 */
export async function playClip(video, {
  src, clip, rtBasis = RT_BASIS, onStart, countdown, firstFrame: shownFirstFrame = null, earlyPresses = 0,
}) {
  if (!hasVideoFrameCallback()) throw new Error('requestVideoFrameCallback fehlt');

  const presses = [];
  let countdownPresses = earlyPresses;
  // True until playback starts: presses before that never count as a response.
  let beforePlay = true;
  let focusLost = false;
  let fullscreenLeft = false;
  let waitingEvents = 0;
  const wasFullscreen = Boolean(document.fullscreenElement);

  const onKeyDown = (e) => {
    if (e.code !== 'Space') return;
    e.preventDefault(); // no scrolling, no button activation
    if (e.repeat) return;
    if (beforePlay) {
      countdownPresses += 1;
      return;
    }
    // event.timeStamp, not performance.now(): the handler may run late.
    presses.push({ keyPerfMs: e.timeStamp, currentTimeS: video.currentTime });
  };
  const onKeyUp = (e) => {
    if (e.code === 'Space') e.preventDefault(); // buttons fire on keyup
  };
  const onBlur = () => { focusLost = true; };
  const onVisibility = () => { if (document.hidden) focusLost = true; };
  const onFullscreen = () => {
    if (wasFullscreen && !document.fullscreenElement) fullscreenLeft = true;
  };
  const onWaiting = () => { waitingEvents += 1; };

  window.addEventListener('keydown', onKeyDown, { capture: true });
  window.addEventListener('keyup', onKeyUp, { capture: true });
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('fullscreenchange', onFullscreen);
  video.addEventListener('waiting', onWaiting);

  let tracker = null;
  let firstFrame = null;
  let countdownTiming = null;
  try {
    if (countdown) firstFrame = shownFirstFrame ?? await showFirstFrame(video, src);
    else await prepare(video, src);

    const playback = async () => {
      beforePlay = false;
      countdown?.onDone?.();
      tracker = trackFrames(video);
      const ended = once(video, 'ended');
      const failed = once(video, 'error').then(() => {
        throw new Error(`Videofehler: ${video.error?.message || video.error?.code}`);
      });
      await video.play();
      onStart?.();
      await Promise.race([ended, failed]);
    };

    if (countdown) {
      countdownTiming = await playAfterCountdown({ seconds: countdown.seconds, onTick: countdown.onTick, play: playback });
    } else {
      await playback();
    }
  } finally {
    tracker?.stop();
    window.removeEventListener('keydown', onKeyDown, { capture: true });
    window.removeEventListener('keyup', onKeyUp, { capture: true });
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisibility);
    document.removeEventListener('fullscreenchange', onFullscreen);
    video.removeEventListener('waiting', onWaiting);
  }

  const trial = scoreTrial({
    tp: clip.tp,
    eventTimeS: clip.event_time_s,
    firstPress: presses[0] ?? null,
    nPresses: presses.length,
    frames: tracker.frames,
    focusLost,
    fullscreenLeft,
    rtBasis,
  });

  const f = tracker.frames;
  return {
    trial,
    raw: {
      presses,
      // Video time of every press, resolved like the first one (used by the
      // measurement validation; not part of the trials CSV).
      pressTimes: presses.map((p) => ({ ...p, ...(videoTimeAtKey(f, p.keyPerfMs) ?? {}) })),
      framesReported: f.length,
      // presentedFrames counts every composited frame, including ones whose
      // callback was skipped; the difference to the clip length shows drops.
      framesPresented: f.length ? f[f.length - 1].presentedFrames - f[0].presentedFrames + 1 : 0,
      firstMediaTime: f.length ? f[0].mediaTime : null,
      lastMediaTime: f.length ? f[f.length - 1].mediaTime : null,
      missingPresentationTime: tracker.missingPresentationTime,
      waitingEvents,
      // Quality columns of the trials CSV (frames_ausgefallen, waiting_events).
      quality: playbackQuality({ frames: f, waitingEvents }),
      // Countdown (SPEC §2): configured length, Space presses during it (not scored),
      // measured length in seconds and how the first frame was confirmed.
      countdownS: countdown ? countdown.seconds : null,
      countdownPresses: countdown ? countdownPresses : null,
      countdownActualS: countdownTiming ? (countdownTiming.endedAt - countdownTiming.startedAt) / 1000 : null,
      firstFrame,
    },
  };
}
