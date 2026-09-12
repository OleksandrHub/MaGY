/**
 * Shared file download / upload helpers (Local-First backups, CSV exports).
 * Single source of truth — was copy-pasted across settings and its store.
 */

/** `prefix-2026-09-12.csv` — dated filename for exports. */
export const datedFilename = (prefix: string, ext: string): string =>
  `${prefix}-${new Date().toISOString().split('T')[0]}.${ext}`;

/** Triggers a browser download of in-memory text content. */
export const downloadTextFile = (filename: string, content: string, mime: string): void => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

/** Downloads any JSON-serializable value as a pretty-printed `.json` file. */
export const downloadJson = (filename: string, data: unknown): void =>
  downloadTextFile(filename, JSON.stringify(data, null, 2), 'application/json');

/** Escapes one CSV cell (quotes doubled, wrapped in quotes). */
export const escapeCsvCell = (value: string): string => `"${value.replaceAll('"', '""')}"`;

/** Builds CSV text (with BOM for spreadsheets) from headers + row cells. */
export const buildCsv = (headers: string[], rows: string[][]): string =>
  '\uFEFF' +
  [headers.join(','), ...rows.map((cells) => cells.join(','))].join('\n');

/** Downloads a CSV table (with BOM so Excel/Sheets open it correctly). */
export const downloadCsv = (filename: string, headers: string[], rows: string[][]): void =>
  downloadTextFile(filename, buildCsv(headers, rows), 'text/csv;charset=utf-8');

/** Reads a user-picked file as text (backup import). Rejects on read error. */
export const readFileAsText = (file: File): Promise<string> =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
