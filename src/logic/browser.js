// Browsers excluded from participation (SPEC §2, §8). Pure.

/**
 * Firefox (and Gecko browsers that identify as Firefox) failed the timing
 * validation of 8 December 2026, although it offers requestVideoFrameCallback.
 */
export function isExcludedBrowser(userAgent) {
  return /\bFirefox\/\d/.test(String(userAgent ?? ''));
}
