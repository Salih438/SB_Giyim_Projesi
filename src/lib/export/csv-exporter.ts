/**
 * RFC 4180-Compliant CSV Exporter with UTF-8 BOM encoding for Microsoft Excel
 */

function escapeCSVField(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  // If field contains comma, quote, or newline, escape double quotes and wrap in quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCSV<T extends Record<string, unknown>>(
  columns: Array<{ key: keyof T | string; label: string; format?: (row: T) => unknown }>,
  rows: T[],
): string {
  const header = columns.map((col) => escapeCSVField(col.label)).join(';');
  const dataLines = rows.map((row) => {
    return columns
      .map((col) => {
        const val = col.format ? col.format(row) : (row as Record<string, unknown>)[col.key as string];
        return escapeCSVField(val);
      })
      .join(';');
  });

  // \uFEFF is UTF-8 Byte Order Mark (BOM) for Excel
  return '\uFEFF' + [header, ...dataLines].join('\r\n');
}
