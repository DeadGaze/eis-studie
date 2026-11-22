import { MINION_MAX } from './clips.js';

// Validation of participant answers. Pure.

/**
 * Minion count: whole number 0..20 (SPEC §2). Digits only, no sign, no
 * decimals, no leading zeros (except "0" itself). Surrounding spaces are ok.
 *
 * @returns {{ok: true, value: number} | {ok: false, reason: 'empty'|'invalid'|'range'}}
 */
export function parseMinionAnswer(input) {
  const s = String(input ?? '').trim();
  if (s === '') return { ok: false, reason: 'empty' };
  if (!/^(0|[1-9][0-9]*)$/.test(s)) return { ok: false, reason: 'invalid' };
  const value = Number(s);
  if (value > MINION_MAX) return { ok: false, reason: 'range' };
  return { ok: true, value };
}
