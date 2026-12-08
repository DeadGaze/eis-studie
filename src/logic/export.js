// Contents of the two result files (SPEC §7). Pure; the session object is
// assembled in main.js.
import { APP_VERSION } from '../config.js';
import { TRIAL_COLUMNS } from './records.js';
import { toCsv } from './csv-write.js';
import { buildResultFile, randomToken } from './result-file.js';

export const TLX_KEYS = Object.freeze([
  'geistig', 'koerperlich', 'zeitlich', 'leistung', 'anstrengung', 'frustration',
]);

export const DISPLAY_KEYS = Object.freeze([
  'screen_width', 'screen_height', 'device_pixel_ratio', 'inner_width', 'inner_height',
  'physisch_screen_breite', 'physisch_screen_hoehe',
  'physisch_viewport_breite', 'physisch_viewport_hoehe',
  'video_breite_px', 'video_hoehe_px', 'video_skalierung', 'hz_geschaetzt', 'browser',
]);

/** `result` is the one file the app writes; trials/fragebogen are the table names inside it (and the old file names). */
export function fileNames(id) {
  return { result: `P${id}_ergebnis.txt`, trials: `P${id}_trials.csv`, fragebogen: `P${id}_fragebogen.csv` };
}

/** Minutes between two ISO timestamps, one decimal; null if one is missing. */
export function durationMinutes(startIso, endIso) {
  const ms = Date.parse(endIso) - Date.parse(startIso);
  if (!Number.isFinite(ms)) return null;
  return Math.round(ms / 6000) / 10;
}

/** Minutes as text with exactly one decimal ("8.4", "12.0"); null stays null. */
export function formatMinutes(minutes) {
  return Number.isFinite(minutes) ? minutes.toFixed(1) : null;
}

export function trialsCsv(session) {
  return toCsv(TRIAL_COLUMNS, session.trials ?? []);
}

/**
 * Ordered [key, value] pairs for P<id>_fragebogen.csv.
 * @param {object} session
 * @param {string[]} demographicKeys  order of the demographic fields (SPEC §2)
 */
export function fragebogenEntries(session, demographicKeys) {
  const end = session.finishedAt ?? session.updatedAt ?? null;
  const entries = [
    ['app_version', APP_VERSION],
    ['proband', session.id],
    ['id_art', session.kind],
    ['gruppe', session.group],
    ['status', session.status],
    ['start_iso', session.startedAt],
    ['ende_iso', end],
    // Always exactly one decimal (SPEC §7), e.g. "8.4" or "12.0".
    ['dauer_min', formatMinutes(durationMinutes(session.startedAt, end))],
    ['einwilligung', session.einwilligung ?? null],
    ['einwilligung_zeit', session.einwilligungZeit ?? null],
    ['einwilligung_version', session.einwilligungVersion ?? null],
    // Restart after an aborted session in this browser (SPEC §2, §7).
    ['neustart', session.neustart ?? 'nein'],
    ['vorherige_sitzungen', session.vorherigeSitzungen ?? 0],
  ];
  for (const b of session.blocks ?? []) {
    entries.push([`block${b.block}_position`, b.position]);
    entries.push([`block${b.block}_satz`, b.satz]);
    entries.push([`block${b.block}_seed`, b.seed]);
  }
  const demo = session.demographics ?? {};
  for (const key of demographicKeys) entries.push([key, demo[key] ?? null]);
  for (const block of [1, 2]) {
    const values = session.tlx?.[block] ?? {};
    for (const key of TLX_KEYS) entries.push([`tlx_b${block}_${key}`, values[key] ?? null]);
  }
  entries.push(['offene_antwort', session.openAnswer ?? null]);
  // Preference from the closing question: R / L (same spelling as the position
  // column) or "gleich" (no difference). Empty if the session ended before it.
  entries.push(['praef_position', session.praefPosition ?? null]);
  // Order in which the options were shown: "R-L" or "L-R" ("kein Unterschied" last),
  // src/logic/preference.js.
  entries.push(['praef_reihenfolge', session.praefReihenfolge ?? null]);
  const display = session.display ?? {};
  for (const key of DISPLAY_KEYS) entries.push([key, display[key] ?? null]);
  return entries;
}

export function fragebogenCsv(session, demographicKeys) {
  const rows = fragebogenEntries(session, demographicKeys).map(([schluessel, wert]) => ({ schluessel, wert }));
  return toCsv(['schluessel', 'wert'], rows);
}

/**
 * Text of P<id>_ergebnis.txt: both tables in one file (SPEC §7). Download and
 * "Ergebnis kopieren" use this same text; the token is random per call.
 */
export function resultFileText(session, demographicKeys, token = randomToken()) {
  return buildResultFile({
    id: session.id,
    trialsCsv: trialsCsv(session),
    fragebogenCsv: fragebogenCsv(session, demographicKeys),
    token,
  });
}
