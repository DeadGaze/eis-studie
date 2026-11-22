import { MIN_PHYSICAL_WIDTH, MIN_PHYSICAL_HEIGHT } from '../config.js';

// Physical-pixel size checks (SPEC §2, Darstellung). Pure.

/** CSS pixels x devicePixelRatio, rounded to whole physical pixels. */
export function physicalSize(cssWidth, cssHeight, devicePixelRatio) {
  const dpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return {
    width: Math.round(cssWidth * dpr),
    height: Math.round(cssHeight * dpr),
  };
}

/**
 * Size of the visible video picture inside a box with object-fit: contain
 * (without the black bars), in CSS pixels.
 */
export function videoContentSize(boxWidth, boxHeight, videoWidth = 1920, videoHeight = 1080) {
  const scale = Math.min(boxWidth / videoWidth, boxHeight / videoHeight);
  return { width: videoWidth * scale, height: videoHeight * scale };
}

/** video_skalierung = displayed width x devicePixelRatio / 1920 (SPEC §7). */
export function videoScale(contentWidthCss, devicePixelRatio, videoWidth = 1920) {
  return (contentWidthCss * devicePixelRatio) / videoWidth;
}

/**
 * Rough refresh-rate estimate from requestAnimationFrame timestamps (ms):
 * median of consecutive differences, as Hz with one decimal. null if fewer
 * than two timestamps or a non-positive median.
 */
export function estimateRefreshHz(timestamps) {
  const diffs = [];
  for (let i = 1; i < timestamps.length; i++) diffs.push(timestamps[i] - timestamps[i - 1]);
  if (diffs.length === 0) return null;
  diffs.sort((a, b) => a - b);
  const mid = Math.floor(diffs.length / 2);
  const median = diffs.length % 2 ? diffs[mid] : (diffs[mid - 1] + diffs[mid]) / 2;
  if (!(median > 0)) return null;
  return Math.round((1000 / median) * 10) / 10;
}

/** True if the physical size is at least the configured minimum. */
export function meetsMinSize(cssWidth, cssHeight, devicePixelRatio,
  minWidth = MIN_PHYSICAL_WIDTH, minHeight = MIN_PHYSICAL_HEIGHT) {
  const p = physicalSize(cssWidth, cssHeight, devicePixelRatio);
  return p.width >= minWidth && p.height >= minHeight;
}
