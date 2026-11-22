// Deterministic 32-bit integer PRNG utilities (SPEC §3).
// All arithmetic stays on 32-bit integers (Math.imul, >>>, |), no floats.

const UINT32_RANGE = 2 ** 32; // exact in IEEE double

/** seed = id * 10 + block. Block is 1 or 2. */
export function seedFor(id, block) {
  if (!Number.isSafeInteger(id) || id < 0) {
    throw new RangeError(`seedFor: id must be a non-negative integer, got ${id}`);
  }
  if (block !== 1 && block !== 2) {
    throw new RangeError(`seedFor: block must be 1 or 2, got ${block}`);
  }
  return id * 10 + block;
}

/** splitmix32 finaliser: spreads neighbouring seeds (171, 172, 181 ...) apart. */
export function splitmix32(x) {
  let z = (x + 0x9e3779b9) | 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
  return (z ^ (z >>> 16)) >>> 0;
}

/** mulberry32: returns a function yielding uint32 values in [0, 2^32). */
export function mulberry32(state) {
  let a = state >>> 0;
  return function nextUint32() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
}

/** Generator for a study seed: mulberry32 seeded with splitmix32(seed). */
export function createRng(seed) {
  if (!Number.isSafeInteger(seed)) {
    throw new RangeError(`createRng: seed must be an integer, got ${seed}`);
  }
  return mulberry32(splitmix32(seed));
}

/**
 * Uniform integer in [0, n) without modulo bias: values at or above the
 * largest multiple of n below 2^32 are rejected and redrawn.
 */
export function randomIndex(nextUint32, n) {
  if (!Number.isInteger(n) || n < 1 || n > UINT32_RANGE) {
    throw new RangeError(`randomIndex: n out of range: ${n}`);
  }
  const limit = UINT32_RANGE - (UINT32_RANGE % n);
  let u;
  do {
    u = nextUint32();
  } while (u >= limit);
  return u % n;
}
