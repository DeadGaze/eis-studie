// Display order of the preference question (SPEC §2, point 8). Pure.
//
// The first two options (minimap right / left) are shown in a per-ID order that is
// deterministic but looks random; "kein Unterschied" is always last. The order is
// logged as praef_reihenfolge ("R-L" or "L-R").
//
// This must NOT touch the random stream of the clip order or the group assignment
// (src/logic/shuffle.js, plan.js, groups.js): it only calls the stateless hash
// splitmix32 with its own salt, never createRng/seedFor. test/preference.test.js pins
// the plans of all valid IDs by checksum.
import { splitmix32 } from './random.js';

// Arbitrary constant so the bit is independent of seed = id * 10 + block.
const SALT = 0x50524546; // "PREF"

export const PREFERENCE_ORDERS = Object.freeze(['R-L', 'L-R']);

/** 'R-L' or 'L-R' for a participant ID. */
export function preferenceOrderFor(id) {
  if (!Number.isSafeInteger(id) || id < 0) {
    throw new RangeError(`preferenceOrderFor: id must be a non-negative integer, got ${id}`);
  }
  return PREFERENCE_ORDERS[splitmix32((id ^ SALT) | 0) & 1];
}

/**
 * The option list in display order.
 * @param {Array<{value: string}>} options  TEXTS.preferenceOptions (R, L, gleich)
 * @param {'R-L'|'L-R'} order
 */
export function orderPreferenceOptions(options, order) {
  if (!PREFERENCE_ORDERS.includes(order)) throw new RangeError(`unknown order ${order}`);
  const [first, second] = order.split('-');
  const byValue = (v) => options.find((o) => o.value === v);
  return [byValue(first), byValue(second), byValue('gleich')];
}
