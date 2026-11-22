import { RT_WINDOW_MAX_MS, EVENT_TIME_MIN_S, FPS } from '../config.js';
import { isOnFrameBoundary } from './frames.js';

// Rules from SPEC §4.

export const CLIP_COLUMNS = Object.freeze([
  'datei', 'szene', 'position', 'satz', 'tp', 'ziel',
  'event_time_s', 'minion_farbe', 'minion_soll', 'dauer_s',
]);

export const POSITIONS = Object.freeze(['R', 'L']);
export const SETS = Object.freeze(['A', 'B']);
export const TARGETS = Object.freeze(['rot1', 'rot2', 'blau1', 'blau2']);
export const MINION_COLORS = Object.freeze(['blau', 'rot']);
export const MINION_MAX = 20;
export const PRACTICE_SCENE = 0;
// Practice clips carry satz 'uebung' (own type, SPEC §4) and scene 0.
export const PRACTICE_SET = 'uebung';
export const PRACTICE_PER_POSITION = 2;
export const TP_PER_SET = 4;
export const CATCH_PER_SET = 2;

const pad2 = (n) => String(n).padStart(2, '0');

/**
 * Expected file name for a scene (1..12) or a practice clip (scene 0,
 * practice = 1 or 2: uebung1_R.mp4, uebung2_R.mp4).
 */
export function clipFileName(szene, position, practice = 1) {
  return szene === PRACTICE_SCENE
    ? `uebung${practice}_${position}.mp4`
    : `szene${pad2(szene)}_${position}.mp4`;
}

/** Set (A/B) of a scene; 'uebung' for the practice clips. */
export function setForScene(szene) {
  if (szene === PRACTICE_SCENE) return PRACTICE_SET;
  return szene <= 6 ? 'A' : 'B';
}

/** Name without position and extension (the R and L file of one scene share it). */
export const sceneStem = (datei) => datei.replace(/_(R|L)\.mp4$/, '');

/** All 28 expected file names. */
export function expectedFiles() {
  const files = [];
  for (const position of POSITIONS) {
    for (let p = 1; p <= PRACTICE_PER_POSITION; p++) files.push(clipFileName(PRACTICE_SCENE, position, p));
    for (let s = 1; s <= 12; s++) files.push(clipFileName(s, position));
  }
  return files;
}

const FILE_PATTERN = /^(?:szene(0[1-9]|1[0-2])|(uebung[12]))_(R|L)\.mp4$/;
const INT_PATTERN = /^(0|[1-9][0-9]*)$/;
const DECIMAL_PATTERN = /^(0|[1-9][0-9]*)(\.[0-9]+)?$/;

const parseIntStrict = (s) => (INT_PATTERN.test(s) ? Number(s) : null);
const parseDecimalStrict = (s) => (DECIMAL_PATTERN.test(s) ? Number(s) : null);

/**
 * Validate clips.csv rows (as produced by parseCsv) against SPEC §4.
 *
 * errors:   structural problems; the app must not start.
 * warnings: timing rules; the app starts anyway, tools/validate-clips.js
 *           treats them as errors.
 *
 * @param {Array<Record<string,string>>} rows
 * @param {{rtWindowMaxMs?: number, eventTimeMinS?: number, fps?: number}} [options]
 * @returns {{errors: string[], warnings: string[], clips: object[]}}
 *   clips: typed rows (numbers parsed, event_time_s null for catch clips);
 *   only meaningful when errors is empty.
 */
export function validateClips(
  rows,
  { rtWindowMaxMs = RT_WINDOW_MAX_MS, eventTimeMinS = EVENT_TIME_MIN_S, fps = FPS } = {},
) {
  const errors = [];
  const warnings = [];
  const clips = [];

  if (!Array.isArray(rows)) {
    return { errors: ['Clip-Tabelle ist keine Liste'], warnings, clips };
  }

  if (rows.length > 0) {
    const missing = CLIP_COLUMNS.filter((c) => !(c in rows[0]));
    if (missing.length > 0) {
      errors.push(`Spalten fehlen: ${missing.join(', ')}`);
      return { errors, warnings, clips };
    }
  }

  const expected = expectedFiles();
  if (rows.length !== expected.length) {
    errors.push(`${rows.length} Zeilen, erwartet ${expected.length}`);
  }

  const seen = new Set();

  rows.forEach((row, i) => {
    const where = `Zeile ${i + 2} (${row.datei || 'ohne Datei'})`;
    const err = (msg) => errors.push(`${where}: ${msg}`);

    const m = FILE_PATTERN.exec(row.datei);
    if (!m) {
      err('Dateiname entspricht nicht szeneNN_R/L.mp4 oder uebung1_R/L.mp4, uebung2_R/L.mp4');
      return;
    }
    if (seen.has(row.datei)) {
      err('Datei kommt doppelt vor');
      return;
    }
    seen.add(row.datei);

    const fileScene = m[2] ? PRACTICE_SCENE : Number(m[1]);
    const filePosition = m[3];
    const isPractice = fileScene === PRACTICE_SCENE;

    const szene = parseIntStrict(row.szene);
    if (szene !== fileScene) err(`szene ist "${row.szene}", erwartet ${fileScene}`);

    if (row.position !== filePosition) {
      err(`position ist "${row.position}", erwartet ${filePosition}`);
    }

    const expectedSet = setForScene(fileScene);
    if (row.satz !== expectedSet) {
      err(`satz ist "${row.satz}", erwartet "${expectedSet}"`);
    }

    const tp = row.tp === '1' ? 1 : row.tp === '0' ? 0 : null;
    if (tp === null) err(`tp ist "${row.tp}", erwartet 0 oder 1`);
    if (isPractice && tp !== 1) err('Übungsclip muss einen TP enthalten (tp = 1)');

    const dauer = parseDecimalStrict(row.dauer_s);
    if (dauer === null || dauer <= 0) err(`dauer_s ist "${row.dauer_s}", erwartet Zahl > 0`);

    let eventTime = null;
    if (tp === 1) {
      if (!TARGETS.includes(row.ziel)) {
        err(`ziel ist "${row.ziel}", erwartet ${TARGETS.join('/')}`);
      }
      eventTime = parseDecimalStrict(row.event_time_s);
      if (eventTime === null || eventTime <= 0) {
        err(`event_time_s ist "${row.event_time_s}", erwartet Zahl > 0`);
        eventTime = null;
      } else if (dauer !== null && eventTime >= dauer) {
        err(`event_time_s (${eventTime}) liegt nicht vor dauer_s (${dauer})`);
      } else {
        if (!isOnFrameBoundary(eventTime, fps)) {
          warnings.push(
            `${where}: event_time_s ${eventTime} liegt nicht auf einer Frame-Grenze (k / ${fps})`,
          );
        }
        // The 4 s rule applies to scored clips only, not to practice clips (SPEC §4, 22.11.).
        if (!isPractice && eventTime < eventTimeMinS) {
          warnings.push(
            `${where}: TP-Icon bei ${eventTime} s, erlaubt frühestens ${eventTimeMinS} s nach Clipstart`,
          );
        }
        const windowEnd = eventTime + rtWindowMaxMs / 1000;
        if (dauer !== null && windowEnd > dauer) {
          warnings.push(
            `${where}: Antwortfenster endet bei ${windowEnd.toFixed(3)} s, Clip endet bei ${dauer} s`,
          );
        }
      }
    } else if (tp === 0) {
      if (row.ziel !== '') err('Catch-Clip: ziel muss leer sein');
      if (row.event_time_s !== '') err('Catch-Clip: event_time_s muss leer sein');
    }

    if (!MINION_COLORS.includes(row.minion_farbe)) {
      err(`minion_farbe ist "${row.minion_farbe}", erwartet blau oder rot`);
    }

    const soll = parseIntStrict(row.minion_soll);
    if (soll === null || soll > MINION_MAX) {
      err(`minion_soll ist "${row.minion_soll}", erwartet ganze Zahl 0 bis ${MINION_MAX}`);
    }

    clips.push({
      datei: row.datei,
      szene: fileScene,
      position: filePosition,
      satz: expectedSet,
      tp,
      ziel: tp === 1 ? row.ziel : '',
      event_time_s: eventTime,
      minion_farbe: row.minion_farbe,
      minion_soll: soll,
      dauer_s: dauer,
    });
  });

  const missingFiles = expected.filter((f) => !seen.has(f));
  if (missingFiles.length > 0) errors.push(`Dateien fehlen: ${missingFiles.join(', ')}`);

  // 4 TP and 2 catch scenes per set and position.
  for (const satz of SETS) {
    for (const position of POSITIONS) {
      const inGroup = clips.filter((c) => c.satz === satz && c.position === position);
      const nTp = inGroup.filter((c) => c.tp === 1).length;
      const nCatch = inGroup.filter((c) => c.tp === 0).length;
      if (nTp !== TP_PER_SET || nCatch !== CATCH_PER_SET) {
        errors.push(
          `Satz ${satz}, Position ${position}: ${nTp} TP / ${nCatch} Catch, erwartet ${TP_PER_SET} / ${CATCH_PER_SET}`,
        );
      }
    }
  }

  // R and L file of a scene (or practice clip) show the same content.
  for (const stem of new Set(clips.map((c) => sceneStem(c.datei)))) {
    const r = clips.find((c) => c.datei === `${stem}_R.mp4`);
    const l = clips.find((c) => c.datei === `${stem}_L.mp4`);
    if (!r || !l) continue;
    for (const key of ['tp', 'ziel', 'minion_farbe', 'minion_soll']) {
      if (r[key] !== l[key]) {
        errors.push(
          `${r.datei} / ${l.datei}: ${key} unterscheidet sich (${r[key]} / ${l[key]})`,
        );
      }
    }
  }

  return { errors, warnings, clips };
}
