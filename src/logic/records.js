import { APP_VERSION } from '../config.js';

// Trial rows for P<id>_trials.csv (SPEC §7). Pure.

export const TRIAL_COLUMNS = Object.freeze([
  'app_version', 'proband', 'sitzung_start', 'gruppe', 'seed', 'block', 'position', 'trial_nr', 'uebung_versuch',
  'datei', 'szene', 'satz', 'tp', 'ziel', 'event_time_s',
  'taste_gedrueckt', 'key_video_time_s', 'key_video_time_interp_s', 'key_perf_ms',
  'rt_ms', 'rt_interp_ms', 'rt_basis', 'gueltig', 'fehlalarm', 'verpasst', 'vorzeitig',
  'n_tastendruecke', 'fokus_verloren', 'vollbild_verlassen', 'clip_ok', 'timing_source',
  'minion_farbe', 'minion_soll', 'minion_antwort', 'minion_abweichung',
  'countdown_s', 'countdown_press',
  'frames_ausgefallen', 'waiting_events',
]);

// Quality columns (since 29.11.): playback data only, never part of scoring.
// Older files may lack them (merge tolerates that).
export const QUALITY_COLUMNS = Object.freeze(['frames_ausgefallen', 'waiting_events']);

/**
 * The one canonical filter for practice rows (SPEC §2, §5, §6): practice
 * clips have trial_nr = 0, scored clips 1..6. Accepts numbers and CSV strings.
 * Every analysis or check that must exclude practice uses these two functions.
 */
export const isPracticeRow = (row) => Number(row.trial_nr) === 0;
export const isScoredRow = (row) => Number(row.trial_nr) >= 1;

/**
 * Feedback after a practice clip (SPEC §2): the correct minion count and
 * whether the icon was detected. "Detected" means a hit (gueltig = 1);
 * an early press or no press within the window counts as not detected.
 */
export function practiceFeedback(row) {
  return {
    minionFarbe: row.minion_farbe,
    minionSoll: row.minion_soll,
    iconErkannt: row.tp === 1 && row.gueltig === 1,
  };
}

/**
 * One trial row in TRIAL_COLUMNS order.
 *
 * @param {object} p
 * @param {number} p.id      participant ID
 * @param {string|null} [p.sessionStart]  start_iso of the session (sitzung_start, SPEC §7)
 * @param {number} p.group
 * @param {object} p.step    clip step from the flow (block, position, seed, trialNr, clip)
 * @param {object} p.trial   output of scoreTrial
 * @param {number|null} p.minionAnswer  parsed answer (0..20) or null
 * @param {1|2|3|null} [p.practiceAttempt]  attempt of a practice clip (1 to 3); ignored otherwise
 * @param {{seconds: number, presses: number}|null} [p.countdown]  countdown before the clip
 *   (countdown_s) and Space presses during it (countdown_press, never scored; SPEC §2)
 * @param {{frames_ausgefallen: number|null, waiting_events: number}|null} [p.quality]
 *   playback quality of the clip (playbackQuality); never used for scoring
 */
export function trialRecord({
  id, group, step, trial, minionAnswer, practiceAttempt = 1, sessionStart = null, countdown = null,
  quality = null,
}) {
  const { clip } = step;
  const answer = Number.isInteger(minionAnswer) ? minionAnswer : null;
  const isPractice = step.trialNr === 0;
  const values = {
    app_version: APP_VERSION,
    proband: id,
    sitzung_start: sessionStart,
    gruppe: group,
    seed: step.seed,
    block: step.block,
    position: step.position,
    trial_nr: step.trialNr,
    uebung_versuch: isPractice ? practiceAttempt : null,
    datei: clip.datei,
    szene: clip.szene,
    satz: clip.satz,
    tp: clip.tp,
    ziel: clip.ziel,
    event_time_s: clip.event_time_s,
    ...trial,
    minion_farbe: clip.minion_farbe,
    minion_soll: clip.minion_soll,
    minion_antwort: answer,
    minion_abweichung: answer === null ? null : Math.abs(answer - clip.minion_soll),
    countdown_s: countdown ? countdown.seconds : null,
    countdown_press: countdown ? countdown.presses : null,
    frames_ausgefallen: quality ? quality.frames_ausgefallen : null,
    waiting_events: quality ? quality.waiting_events : null,
  };
  const row = {};
  for (const col of TRIAL_COLUMNS) {
    if (!(col in values)) throw new Error(`trialRecord: column ${col} missing`);
    row[col] = values[col];
  }
  return Object.freeze(row);
}
