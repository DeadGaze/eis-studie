import { FPS } from '../config.js';

// Playback quality of one clip (SPEC §7, columns frames_ausgefallen and
// waiting_events). Pure. A quality feature only: it never feeds scoring.

/**
 * Frames of the clip that the browser did not present.
 *
 * Both spans run from the first to the last frame reported by
 * requestVideoFrameCallback, so frames before the first or after the last
 * callback do not count (the last frame often gets no callback):
 * - expected: frames in the media time span, round(deltaMediaTime * fps) + 1
 * - presented: presentedFrames counter of the last minus the first callback + 1
 *   (the counter includes composited frames whose callback was skipped)
 * Difference, never negative; 0 in the normal case.
 *
 * @param {Array<{mediaTime: number, presentedFrames: number}>} frames
 * @returns {number|null} null without any reported frame
 */
export function framesDropped(frames, fps = FPS) {
  if (!frames || frames.length === 0) return null;
  const first = frames[0];
  const last = frames[frames.length - 1];
  const expected = Math.round((last.mediaTime - first.mediaTime) * fps) + 1;
  const presented = last.presentedFrames - first.presentedFrames + 1;
  return Math.max(0, expected - presented);
}

/**
 * @param {{frames: Array, waitingEvents: number}} p
 * @returns {{frames_ausgefallen: number|null, waiting_events: number}}
 */
export function playbackQuality({ frames, waitingEvents = 0 }, fps = FPS) {
  return {
    frames_ausgefallen: framesDropped(frames, fps),
    waiting_events: Number.isInteger(waitingEvents) && waitingEvents >= 0 ? waitingEvents : 0,
  };
}
