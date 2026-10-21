import { renderMarkdown } from '@/lib/markdown';
import { downloadJson, downloadTextFile, escapeCsvCell } from '@/utils/download';
import { NOWRAP_CELL_MAX, REPORT_FILE_PREFIX, REPORT_SECTION_LABEL_KEY, ReportFormat } from './types';
import type { ReportData, ReportOptions } from './types';
import { rangeLabel, reportFileName } from './utils';
import { reportForExport, reportTables, reportToMarkdown, type Translate } from './format';

// #region Constants

const PRINT_STYLES = `
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #1f1f1f; margin: 0; padding: 10mm 12mm; font-size: 12px; line-height: 1.45; }
  .doc-head { display: flex; justify-content: flex-end; gap: 12px; color: #777; font-size: 10px; border-bottom: 1px solid #e3e3e3; padding-bottom: 6px; margin-bottom: 16px; }
  h1 { font-size: 20px; margin: 0 0 6px; }
  h2 { font-size: 14px; margin: 20px 0 8px; }
  h3 { font-size: 12px; margin: 14px 0 6px; }
  ul { padding-left: 18px; margin: 4px 0; }
  li { margin: 2px 0; }
  table { width: 100%; border-collapse: collapse; margin: 4px 0 8px; page-break-inside: auto; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #d9d9d9; padding: 5px 7px; text-align: left; vertical-align: top; }
  th, td.nowrap { white-space: nowrap; }
  td { overflow-wrap: anywhere; }
  th { background: #f3f3f3; font-weight: 600; }
  tbody tr:nth-child(even) td { background: #fafafa; }
  input[type='checkbox'] { margin: 0 6px 0 0; }
`;

// #endregion

// #region Internal helpers

const fileBase = (report: ReportData): string => `${REPORT_FILE_PREFIX}-${reportFileName(report.range)}`;

const csvText = (report: ReportData, options: ReportOptions, t: Translate): string => {
  const lines: string[] = [];
  const line = (cells: string[]) => lines.push(cells.map(escapeCsvCell).join(','));
  reportTables(report, options, t).forEach((table) => {
    const heading = [t(REPORT_SECTION_LABEL_KEY[table.section]), table.title].filter(Boolean).join(' — ');
    line([heading]);
    line(table.headers);
    table.rows.forEach(line);
    lines.push('');
  });
  return `\uFEFF${lines.join('\n')}`;
};

const printReport = (report: ReportData, options: ReportOptions, t: Translate): void => {
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) {
    frame.remove();
    return;
  }
  const head = `<div class="doc-head"><span>${rangeLabel(report.range)}</span><span>${fileBase(report)}</span></div>`;
  doc.open();
  doc.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${fileBase(report)}</title><style>${PRINT_STYLES}</style></head><body>${head}${renderMarkdown(reportToMarkdown(report, options, t))}</body></html>`
  );
  doc.close();
  doc.querySelectorAll('td').forEach((cell) => {
    if ((cell.textContent ?? '').length <= NOWRAP_CELL_MAX) cell.classList.add('nowrap');
  });
  win.addEventListener('afterprint', () => frame.remove(), { once: true });
  win.focus();
  win.print();
};

// #endregion

// #region Public API

export const exportReport = (report: ReportData, options: ReportOptions, format: ReportFormat, t: Translate): void => {
  const base = fileBase(report);
  switch (format) {
    case ReportFormat.Markdown:
      downloadTextFile(`${base}.md`, reportToMarkdown(report, options, t), 'text/markdown;charset=utf-8');
      return;
    case ReportFormat.Json:
      downloadJson(`${base}.json`, reportForExport(report, options));
      return;
    case ReportFormat.Csv:
      downloadTextFile(`${base}.csv`, csvText(report, options, t), 'text/csv;charset=utf-8');
      return;
    default:
      printReport(report, options, t);
  }
};

// #endregion
