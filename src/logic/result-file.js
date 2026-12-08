// One result file instead of two (SPEC §7). Pure: no DOM, no file access.
//
//   ### EIS-ERGEBNIS v1 token=<16 hex> trials_zeilen=<N> fragebogen_zeilen=<M>
//   ### <token> FILE P<id>_trials.csv
//   <trials table, with header>
//   ### <token> FILE P<id>_fragebogen.csv
//   <questionnaire table, with header>
//   ### <token> END
//
// The token is random per export so free text (offene_antwort) cannot imitate
// a separator line. Only lines that start exactly with "### <token> " separate.

const HEADER_RE = /^### EIS-ERGEBNIS v1 token=([0-9a-f]{16}) trials_zeilen=(\d+) fragebogen_zeilen=(\d+)$/;
const FILE_RE = /^P(\d+)_(trials|fragebogen)\.csv$/;

export class ResultFileError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ResultFileError';
  }
}

/** 16 random hex characters. `getRandomValues` is crypto.getRandomValues in the browser. */
export function randomToken(getRandomValues = (a) => globalThis.crypto.getRandomValues(a)) {
  const bytes = getRandomValues(new Uint8Array(8));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Number of CSV records after the header line (RFC 4180: line breaks inside
 * quotes belong to the record). Used for trials_zeilen / fragebogen_zeilen.
 */
export function countCsvDataRecords(csv) {
  let records = 0;
  let quoted = false;
  let open = false; // a record has started (some character since the last line end)
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (quoted) {
      if (c === '"') {
        if (csv[i + 1] === '"') i++;
        else quoted = false;
      }
    } else if (c === '"') {
      quoted = true;
      open = true;
    } else if (c === '\n') {
      records += 1;
      open = false;
    } else if (c !== '\r') {
      open = true;
    }
  }
  if (open) records += 1;
  return Math.max(0, records - 1);
}

const withNewline = (text) => (text.endsWith('\n') ? text : `${text}\n`);

/**
 * Build the text of P<id>_ergebnis.txt.
 * @param {{id: number|string, trialsCsv: string, fragebogenCsv: string, token: string}} p
 */
export function buildResultFile({
  id, trialsCsv, fragebogenCsv, token,
}) {
  if (!/^[0-9a-f]{16}$/.test(token)) throw new ResultFileError('Token muss aus 16 Hex-Zeichen bestehen');
  const trials = withNewline(trialsCsv);
  const fragebogen = withNewline(fragebogenCsv);
  const prefix = `### ${token} `;
  for (const text of [trials, fragebogen]) {
    if (text.split('\n').some((l) => l.startsWith(prefix))) {
      throw new ResultFileError('Eine Datenzeile beginnt wie eine Trennzeile (Token neu erzeugen)');
    }
  }
  return `### EIS-ERGEBNIS v1 token=${token} trials_zeilen=${countCsvDataRecords(trials)} `
    + `fragebogen_zeilen=${countCsvDataRecords(fragebogen)}\n`
    + `${prefix}FILE P${id}_trials.csv\n${trials}`
    + `${prefix}FILE P${id}_fragebogen.csv\n${fragebogen}`
    + `${prefix}END\n`;
}

/**
 * Take a result file apart again.
 * @param {string} text
 * @returns {{id: number, token: string, trialsName: string, fragebogenName: string,
 *   trials: string, fragebogen: string, trialsRows: number, fragebogenRows: number}}
 * @throws {ResultFileError} on a truncated or inconsistent file
 */
export function splitResultFile(text) {
  const lines = String(text).replace(/^﻿/, '').split(/\r?\n/);
  const head = HEADER_RE.exec(lines[0] ?? '');
  if (!head) throw new ResultFileError('Kopfzeile „### EIS-ERGEBNIS v1 token=… trials_zeilen=… fragebogen_zeilen=…“ fehlt oder ist fehlerhaft');
  const [, token, trialsCount, fragebogenCount] = head;
  const prefix = `### ${token} `;

  const sections = [];
  let current = null;
  let end = false;
  for (let i = 1; i < lines.length; i++) {
    const l = lines[i];
    if (end) {
      if (l !== '') throw new ResultFileError('Nach der END-Zeile steht noch Text');
    } else if (l.startsWith(prefix)) {
      const rest = l.slice(prefix.length);
      if (rest === 'END') {
        end = true;
        current = null;
      } else if (rest.startsWith('FILE ')) {
        current = { name: rest.slice(5), lines: [] };
        sections.push(current);
      } else {
        throw new ResultFileError(`Unbekannte Trennzeile: ${l}`);
      }
    } else if (current) {
      current.lines.push(l);
    } else if (l !== '') {
      throw new ResultFileError('Text zwischen Kopfzeile und erstem Abschnitt');
    }
  }
  if (!end) throw new ResultFileError('Datei abgeschnitten: die END-Zeile fehlt');
  if (sections.length !== 2) throw new ResultFileError(`Erwartet 2 Abschnitte, gefunden ${sections.length}`);

  const [t, f] = sections;
  const tm = FILE_RE.exec(t.name);
  const fm = FILE_RE.exec(f.name);
  if (!tm || tm[2] !== 'trials') throw new ResultFileError(`Erster Abschnitt muss P<id>_trials.csv sein, nicht „${t.name}“`);
  if (!fm || fm[2] !== 'fragebogen') throw new ResultFileError(`Zweiter Abschnitt muss P<id>_fragebogen.csv sein, nicht „${f.name}“`);
  if (tm[1] !== fm[1]) throw new ResultFileError(`Die Abschnitte gehören zu verschiedenen IDs (${tm[1]} und ${fm[1]})`);

  // Every line of a section is followed by a line break (the next separator line starts after it).
  const body = (s) => (s.lines.length ? `${s.lines.join('\n')}\n` : '');
  const trials = body(t);
  const fragebogen = body(f);
  const trialsRows = countCsvDataRecords(trials);
  const fragebogenRows = countCsvDataRecords(fragebogen);
  if (trialsRows !== Number(trialsCount)) {
    throw new ResultFileError(`trials_zeilen ${trialsCount} laut Kopfzeile, gefunden ${trialsRows} (Datei abgeschnitten oder verändert)`);
  }
  if (fragebogenRows !== Number(fragebogenCount)) {
    throw new ResultFileError(`fragebogen_zeilen ${fragebogenCount} laut Kopfzeile, gefunden ${fragebogenRows} (Datei abgeschnitten oder verändert)`);
  }
  return {
    id: Number(tm[1]), token, trialsName: t.name, fragebogenName: f.name, trials, fragebogen, trialsRows, fragebogenRows,
  };
}
