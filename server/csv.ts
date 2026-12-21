/**
 * Safe CSV serialization and parsing helpers.
 * Protects exported spreadsheets against formula injection.
 */

function neutralizeCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : Array.isArray(value) ? value.join('; ') : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function toCsv(rows: Array<Record<string, unknown>>, headers?: string[]): string {
  if (rows.length === 0) {
    return headers ? headers.join(',') + '\n' : '';
  }
  const cols = headers ?? Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  const headerLine = cols.map(neutralizeCell).join(',');
  const lines = rows.map((row) => cols.map((col) => neutralizeCell(row[col])).join(','));
  return [headerLine, ...lines].join('\n') + '\n';
}

export function parseCsv(input: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let current: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
