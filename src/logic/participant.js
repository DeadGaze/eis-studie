import { ID_RANGES } from '../config.js';

// Digits only, no sign, no leading zero, at most 3 digits.
const ID_PATTERN = /^[1-9][0-9]{0,2}$/;

/**
 * Parse the participant ID from a URL fragment such as "#id=17".
 * The fragment is used (not the query string) so the ID never reaches a server.
 *
 * @param {string} hash  location.hash, with or without leading "#"
 * @returns {{ok: true, id: number, kind: 'echt'|'test'}
 *          | {ok: false, reason: 'missing'|'ambiguous'|'invalid'|'out_of_range'}}
 */
export function parseParticipantId(hash) {
  const fragment = typeof hash === 'string' ? hash.replace(/^#/, '') : '';
  const params = new URLSearchParams(fragment);
  const values = params.getAll('id');

  if (values.length === 0) return { ok: false, reason: 'missing' };
  if (values.length > 1) return { ok: false, reason: 'ambiguous' };

  const raw = values[0];
  if (!ID_PATTERN.test(raw)) return { ok: false, reason: 'invalid' };

  const id = Number(raw);
  const range = ID_RANGES.find((r) => id >= r.min && id <= r.max);
  if (!range) return { ok: false, reason: 'out_of_range' };

  return { ok: true, id, kind: range.kind };
}
