import { renderMarkdown } from '@/lib/markdown';
import { downloadJson, downloadTextFile, escapeCsvCell } from '@/utils/download';
import {
  MINUTES_PER_HOUR,
  NOWRAP_CELL_MAX,
  REPORT_FILE_PREFIX,
  REPORT_SECTION_LABEL_KEY,
  ReportFormat,
  WORK_REPORT_FILE_PREFIX,
} from './types';
import type { ReportData, ReportOptions, ReportWorkLog } from './types';
import type { DateRange } from '@/utils/dateRange';
import { currentLocale, formatDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { rangeLabel, reportFileName } from './utils';
import { reportForExport, reportTables, reportToMarkdown, timeShare, workDayLabel, type Translate } from './format';

// #region Constants

const WORK_PRINT_STYLES = `
  @page {
    size: A4 portrait;
    margin: 14mm 16mm 16mm;
    @top-right { content: ' '; }
    @bottom-right { content: counter(page) ' / ' counter(pages); font-size: 9px; color: #8a96a3; }
  }
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Roboto, system-ui, -apple-system, sans-serif; color: #1c2430; margin: 0; font-size: 12.5px; line-height: 1.5; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; border-bottom: 3px solid #0f766e; padding-bottom: 12px; margin-bottom: 18px; }
  h1 { font-size: 22px; margin: 0; color: #0f2a2a; letter-spacing: -0.01em; }
  .period { margin: 4px 0 0; font-size: 15px; color: #0f766e; font-weight: 600; }
  .meta { display: grid; grid-template-columns: auto auto; gap: 2px 12px; margin: 0; font-size: 11.5px; }
  .meta dt { color: #6b7685; }
  .meta dd { margin: 0; font-weight: 600; text-align: right; }
  .tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 22px; }
  .tile { border: 1px solid #d5e3e1; background: #f3f8f7; border-radius: 8px; padding: 10px 12px; }
  .tile span { display: block; font-size: 10.5px; color: #5d6b78; text-transform: uppercase; letter-spacing: 0.04em; }
  .tile strong { display: block; font-size: 19px; color: #0f2a2a; margin-top: 2px; }
  h2 { font-size: 14px; margin: 22px 0 8px; color: #0f2a2a; }
  table { width: 100%; border-collapse: collapse; }
  thead { display: table-header-group; }
  tfoot { display: table-row-group; }
  tr { page-break-inside: avoid; }
  th { background: #0f766e; color: #fff; font-weight: 600; font-size: 11.5px; text-align: left; padding: 7px 9px; }
  td { border-bottom: 1px solid #e3e8ec; padding: 6px 9px; vertical-align: top; }
  tbody tr:nth-child(even) td { background: #f8fafb; }
  tfoot td { font-weight: 700; border-top: 2px solid #0f766e; border-bottom: none; background: #eef6f5; }
  .num { text-align: right; white-space: nowrap; width: 1%; }
  .date { white-space: nowrap; width: 1%; color: #3c4855; }
  .entry { display: inline-block; margin: 0 14px 0 0; }
  .signs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 40px; page-break-inside: avoid; }
  .signs div { display: flex; flex-direction: column; gap: 4px; }
  .signs span { font-size: 11px; color: #6b7685; }
  .signs i { border-bottom: 1px solid #1c2430; height: 28px; }
  .signs small { font-size: 11px; color: #3c4855; }
`;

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

const printHtml = (title: string, styles: string, body: string, prepare?: (doc: Document) => void): void => {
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
  doc.open();
  doc.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${styles}</style></head><body>${body}</body></html>`
  );
  doc.close();
  prepare?.(doc);
  win.addEventListener('afterprint', () => frame.remove(), { once: true });
  win.focus();
  win.print();
};

const printReport = (report: ReportData, options: ReportOptions, t: Translate): void => {
  const head = `<div class="doc-head"><span>${rangeLabel(report.range)}</span><span>${fileBase(report)}</span></div>`;
  printHtml(fileBase(report), PRINT_STYLES, `${head}${renderMarkdown(reportToMarkdown(report, options, t))}`, (doc) => {
    doc.querySelectorAll('td').forEach((cell) => {
      if ((cell.textContent ?? '').length <= NOWRAP_CELL_MAX) cell.classList.add('nowrap');
    });
  });
};

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const timedOnly = (work: ReportWorkLog): ReportWorkLog => ({
  ...work,
  days: work.days.map((day) => ({ ...day, entries: day.entries.filter((entry) => entry.minutes > 0) })),
});

const periodLabel = (range: DateRange): string => {
  const from = new Date(`${range.from}T00:00:00`);
  const to = new Date(`${range.to}T00:00:00`);
  const lastDay = new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate();
  const wholeMonth =
    from.getDate() === 1 &&
    to.getFullYear() === from.getFullYear() &&
    to.getMonth() === from.getMonth() &&
    to.getDate() === lastDay;
  if (!wholeMonth) return rangeLabel(range);
  const month = from.toLocaleDateString(currentLocale(), { month: 'long', year: 'numeric' });
  return month.charAt(0).toLocaleUpperCase() + month.slice(1);
};

const workReportHtml = (work: ReportWorkLog, range: DateRange, employee: string, t: Translate): string => {
  const hours = (minutes: number) =>
    (minutes / MINUTES_PER_HOUR).toLocaleString(currentLocale(), { maximumFractionDigits: 2 });
  const unit = t('reports.workPdf.hoursUnit');
  const avg = work.days.length > 0 ? work.minutes / work.days.length : 0;
  const tiles = [
    [t('reports.workPdf.hours'), `${hours(work.minutes)} ${unit}`],
    [t('reports.workPdf.days'), String(work.days.length)],
    [t('reports.workPdf.avg'), `${hours(avg)} ${unit}`],
    [t('reports.workPdf.items'), String(work.items.length)],
  ];
  const itemRows = work.items
    .map(
      (item, index) =>
        `<tr><td class="num">${index + 1}</td><td>${escapeHtml(item.title)}</td><td class="num">${item.days}</td><td class="num">${hours(item.minutes)}</td><td class="num">${timeShare(item.minutes, work.minutes)}</td></tr>`
    )
    .join('');
  const dayRows = work.days
    .map((day) => {
      const entries = day.entries
        .map((entry) => `<span class="entry">${escapeHtml(entry.title)} — ${hours(entry.minutes)} ${unit}</span>`)
        .join('');
      return `<tr><td class="date">${escapeHtml(workDayLabel(day.date))}</td><td>${entries}</td><td class="num">${hours(day.minutes)}</td></tr>`;
    })
    .join('');
  const total = `<td class="num">${hours(work.minutes)}</td>`;
  return `
    <header class="head">
      <div>
        <h1>${escapeHtml(t('reports.workPdf.title'))}</h1>
        <p class="period">${escapeHtml(periodLabel(range))}</p>
      </div>
      <dl class="meta">
        <dt>${escapeHtml(t('reports.workPdf.employee'))}</dt><dd>${escapeHtml(employee)}</dd>
        <dt>${escapeHtml(t('reports.workPdf.period'))}</dt><dd>${escapeHtml(rangeLabel(range))}</dd>
        <dt>${escapeHtml(t('reports.workPdf.generated'))}</dt><dd>${escapeHtml(formatDateString(todayDateString()))}</dd>
      </dl>
    </header>
    <section class="tiles">
      ${tiles.map(([label, value]) => `<div class="tile"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('')}
    </section>
    <h2>${escapeHtml(t('reports.workPdf.byItem'))}</h2>
    <table>
      <thead><tr><th class="num">${escapeHtml(t('reports.workPdf.colNo'))}</th><th>${escapeHtml(t('reports.workPdf.colItem'))}</th><th class="num">${escapeHtml(t('reports.workPdf.colDays'))}</th><th class="num">${escapeHtml(t('reports.workPdf.colHours'))}</th><th class="num">${escapeHtml(t('reports.workPdf.colShare'))}</th></tr></thead>
      <tbody>${itemRows}</tbody>
      <tfoot><tr><td></td><td>${escapeHtml(t('reports.workPdf.total'))}</td><td class="num">${work.days.length}</td>${total}<td class="num">100%</td></tr></tfoot>
    </table>
    <h2>${escapeHtml(t('reports.workPdf.byDay'))}</h2>
    <table>
      <thead><tr><th>${escapeHtml(t('reports.workPdf.colDate'))}</th><th>${escapeHtml(t('reports.workPdf.colWork'))}</th><th class="num">${escapeHtml(t('reports.workPdf.colHours'))}</th></tr></thead>
      <tbody>${dayRows}</tbody>
      <tfoot><tr><td colspan="2">${escapeHtml(t('reports.workPdf.total'))}</td>${total}</tr></tfoot>
    </table>
    <section class="signs">
      <div><span>${escapeHtml(t('reports.workPdf.signEmployee'))}</span><i></i><small>${escapeHtml(employee)}</small></div>
      <div><span>${escapeHtml(t('reports.workPdf.signManager'))}</span><i></i><small>&nbsp;</small></div>
    </section>`;
};

// #endregion

// #region Public API

export const exportWorkReport = (report: ReportData, employee: string, t: Translate): void => {
  if (!report.work) return;
  const work = timedOnly(report.work);
  printHtml(
    `${WORK_REPORT_FILE_PREFIX}-${reportFileName(report.range)}`,
    WORK_PRINT_STYLES,
    workReportHtml(work, report.range, employee, t)
  );
};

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
