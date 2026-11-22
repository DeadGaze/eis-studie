// CSV writing (SPEC §7): comma, "\n", decimal point, RFC 4180 quoting,
// empty cells for missing values, at most 6 decimals, no exponent notation.

/** One value as CSV text (not yet quoted). */
export function formatValue(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '';
    if (Number.isInteger(value)) return String(value);
    let s = value.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
    if (s === '-0') s = '0';
    return s;
  }
  return String(value);
}

/** Quote a field if it contains a comma, quote or line break. */
export function escapeField(text) {
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Rows (objects) to CSV text with a header line, in the given column order. */
export function toCsv(columns, rows) {
  const lines = [columns.map(escapeField).join(',')];
  for (const row of rows) {
    lines.push(columns.map((c) => escapeField(formatValue(row[c]))).join(','));
  }
  return `${lines.join('\n')}\n`;
}
