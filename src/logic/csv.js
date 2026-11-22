/**
 * Minimal CSV parser for clips.csv: comma separator, header row, no quoting.
 * Fields are trimmed. Empty lines are skipped. Throws on quotes or on rows
 * whose column count differs from the header, instead of guessing.
 *
 * @returns {Array<Record<string, string>>}
 */
export function parseCsv(text) {
  const lines = String(text)
    .replace(/^﻿/, '')
    .split(/\r\n|\n|\r/);

  const rows = [];
  let header = null;

  lines.forEach((line, index) => {
    if (line.trim() === '') return;
    if (line.includes('"')) {
      throw new Error(`CSV Zeile ${index + 1}: Anführungszeichen werden nicht unterstützt`);
    }
    const fields = line.split(',').map((f) => f.trim());
    if (header === null) {
      if (new Set(fields).size !== fields.length) {
        throw new Error('CSV Kopfzeile: doppelte Spaltennamen');
      }
      header = fields;
      return;
    }
    if (fields.length !== header.length) {
      throw new Error(
        `CSV Zeile ${index + 1}: ${fields.length} Spalten, erwartet ${header.length}`,
      );
    }
    const row = {};
    header.forEach((name, i) => {
      row[name] = fields[i];
    });
    rows.push(row);
  });

  if (header === null) throw new Error('CSV ist leer');
  return rows;
}
