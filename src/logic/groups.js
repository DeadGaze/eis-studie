// Counterbalancing table from SPEC §3. Index = group = id mod 4.
const CONDITIONS = Object.freeze([
  [{ position: 'R', satz: 'A' }, { position: 'L', satz: 'B' }],
  [{ position: 'L', satz: 'A' }, { position: 'R', satz: 'B' }],
  [{ position: 'R', satz: 'B' }, { position: 'L', satz: 'A' }],
  [{ position: 'L', satz: 'B' }, { position: 'R', satz: 'A' }],
]);

export const GROUP_COUNT = CONDITIONS.length;

/** Group = id mod 4. */
export function groupFor(id) {
  if (!Number.isSafeInteger(id) || id < 0) {
    throw new RangeError(`groupFor: id must be a non-negative integer, got ${id}`);
  }
  return id % GROUP_COUNT;
}

/**
 * @returns {Array<{block: 1|2, position: 'R'|'L', satz: 'A'|'B'}>}
 */
export function blockConditions(group) {
  if (!Number.isInteger(group) || group < 0 || group >= GROUP_COUNT) {
    throw new RangeError(`blockConditions: unknown group ${group}`);
  }
  return CONDITIONS[group].map((c, i) => ({ block: i + 1, ...c }));
}
