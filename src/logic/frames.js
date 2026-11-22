import { FPS } from '../config.js';

// Frame/time conversions for constant-frame-rate clips whose first frame has
// timestamp 0. Frame k is shown from k/fps to (k+1)/fps.

// event_time_s is written with 6 decimals, so k/fps is off by at most 5e-7 s.
const BOUNDARY_TOLERANCE_S = 1e-5;

function assertFps(fps) {
  if (!Number.isInteger(fps) || fps < 1) throw new RangeError(`invalid fps: ${fps}`);
}

function assertFrame(k) {
  if (!Number.isInteger(k) || k < 0) throw new RangeError(`invalid frame: ${k}`);
}

/** Start time (= timestamp) of frame k. */
export function frameToTime(k, fps = FPS) {
  assertFps(fps);
  assertFrame(k);
  return k / fps;
}

/** Nearest frame index for a timestamp. */
export function timeToFrame(t, fps = FPS) {
  assertFps(fps);
  return Math.round(t * fps);
}

/** True if t is the timestamp of a frame (k / fps), within rounding to 6 decimals. */
export function isOnFrameBoundary(t, fps = FPS) {
  assertFps(fps);
  if (!Number.isFinite(t)) return false;
  return Math.abs(t - Math.round(t * fps) / fps) <= BOUNDARY_TOLERANCE_S;
}

/**
 * Seek target that is guaranteed to land on frame k: the middle of its
 * display interval, far from both boundaries.
 */
export function seekTimeForFrame(k, fps = FPS) {
  assertFps(fps);
  assertFrame(k);
  return (k + 0.5) / fps;
}

/** Number of whole frames in a duration. */
export function frameCount(durationS, fps = FPS) {
  assertFps(fps);
  return Math.round(durationS * fps);
}

/** Seconds with 6 decimals, the format for event_time_s. */
export function formatSeconds(t) {
  return t.toFixed(6);
}
