// Countdown before a clip (SPEC §2). Timing runs on a clock and a frame
// scheduler that are passed in (performance.now / requestAnimationFrame in the
// browser, fakes in tests), never on setInterval. No DOM here.

/** Number shown at `elapsedMs` of a `seconds` countdown: seconds, ..., 1. */
export function countdownNumber(seconds, elapsedMs) {
  return Math.max(1, Math.ceil(seconds - elapsedMs / 1000));
}

/**
 * Run the countdown. onTick(n) is called with 3, 2, 1 (for seconds = 3), each
 * time the number changes, the first call right away. Resolves with the start
 * and end time once `seconds` have passed (checked on animation frames).
 *
 * @param {object} p
 * @param {number} p.seconds
 * @param {(n: number) => void} [p.onTick]
 * @param {() => number} [p.now]
 * @param {(cb: () => void) => void} [p.raf]
 * @returns {Promise<{startedAt: number, endedAt: number}>}
 */
export function runCountdown({
  seconds,
  onTick,
  now = () => performance.now(),
  raf = (cb) => requestAnimationFrame(cb),
}) {
  return new Promise((resolve) => {
    const startedAt = now();
    let shown = null;
    const step = () => {
      const elapsed = now() - startedAt;
      if (elapsed >= seconds * 1000) {
        resolve({ startedAt, endedAt: now() });
        return;
      }
      const n = countdownNumber(seconds, elapsed);
      if (n !== shown) {
        shown = n;
        onTick?.(n);
      }
      raf(step);
    };
    step();
  });
}

/**
 * Countdown first, then play(). play() is never called before the countdown
 * has ended (SPEC §2).
 */
export async function playAfterCountdown({ play, ...countdown }) {
  const timing = await runCountdown(countdown);
  await play();
  return timing;
}
