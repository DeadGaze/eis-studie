import { createRng, randomIndex } from './random.js';

/**
 * Seeded Fisher-Yates shuffle (SPEC §3). No extra rules, no rerolls.
 * Returns a new array; the input is not modified.
 */
export function seededShuffle(items, seed) {
  const out = items.slice();
  const next = createRng(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomIndex(next, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
