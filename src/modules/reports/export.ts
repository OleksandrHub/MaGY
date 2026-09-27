import { renderMarkdown } from '@/lib/markdown';
import { downloadCsv, downloadJson, downloadTextFile, escapeCsvCell } from '@/utils/download';
import { formatDuration } from '@/utils/duration';
import { formatDateString } from '@/modules/tasks/dateUtils';
import { REPORT_FILE_PREFIX, ReportField, ReportFormat, ReportSection } from './types';
import type { ReportData, ReportOptions } from './types';
import { rangeLabel, reportFileName } from './utils';
import {
  fieldLabel,
  reportForExport,
  reportToMarkdown,
  showSection,
  taskCell,
  taskColumns,
  type Translate,
} from './format';

// #region Constants

const PRINT_STYLES = `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #1f1f1f; margin: 0; padding: 14mm 16mm; font-size: 12px; line-height: 1.45; }
  .doc-head { display: flex; justify-content: flex-end; gap: 12px; color: #777; font-size: 10px; border-bottom: 1px solid #e3e3e3; padding-bottom: 6px; margin-bottom: 16px; }
  h1 { font-size: 20px; margin: 0 0 6px; }
  h2 { font-size: 14px; margin: 20px 0 8px; }
  h3 { font-size: 12px; margin: 14px 0 6px; }
  ul { padding-left: 18px; margin: 4px 0; }
  li { margin: 2px 0; }
  table { width: 100%; border-collapse: collapse; margin: 4px 0 8px; page-break-inside: auto; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #d9d9d9; padding: 5px 7px; text-align: left; vertical-align: top; }
  th { background: #f3f3f3; font-weight: 600; }
  tbody tr:nth-child(even) td { background: #fafafa; }
  input[type='checkbox'] { margin: 0 6px 0 0; }
`;

// #endregion

// #region Internal helpers

const fileBase = (report: ReportData): string => `${REPORT_FILE_PREFIX}-${reportFileName(report.range)}`;

const csvTable = (report: ReportData, options: ReportOptions, t: Translate): { headers: string[]; rows: string[][] } => {
  const columns = taskColumns(options);
  const headers = [t('reports.csv.section'), t('reports.csv.item'), ...columns.map((field) => fieldLabel(field, t)), t('reports.csv.value')];
  const rows: string[][] = [];
  const blank = columns.map(() => '');
  const push = (section: string, item: string, value: string | number, taskCells: string[] = blank) =>
    rows.push([section, item, ...taskCells, String(value)].map(escapeCsvCell));
  const { tasks, habits, goals, budget, taxes, notes } = report;

  if (tasks && showSection(options, ReportSection.Tasks)) {
    const section = t('reports.tasks.title');
    [...tasks.completed, ...tasks.overdue, ...tasks.open].forEach((row) => {
      push(section, row.title, '', columns.map((field) => taskCell(row, field, t)));
      if (!options.fields[ReportField.Subtasks]) return;
      row.subtasks.forEach((subtask) => {
        push(fieldLabel(ReportField.Subtasks, t), `${row.title} › ${subtask.title}`, subtask.isCompleted ? '✓' : '○');
      });
    });
  }
  if (tasks && showSection(options, ReportSection.Time)) {
    tasks.timeByProject.forEach(({ name, minutes }) => push(t('reports.time.title'), name, formatDuration(minutes)));
  }
  if (habits && showSection(options, ReportSection.Habits)) {
    habits.forEach((habit) =>
      push(
        t('reports.habits.title'),
        habit.title,
        `${habit.rate}% (${t('reports.habits.counts', { done: habit.done, missed: habit.missed, skipped: habit.skipped })})`
      )
    );
  }
  if (goals && showSection(options, ReportSection.Goals)) {
    goals.forEach((goal) => push(t('reports.goals.title'), goal.title, `${goal.progress}%`));
  }
  if (budget && showSection(options, ReportSection.Budget)) {
    const section = t('reports.budget.title');
    push(section, t('reports.budget.income'), budget.income.toFixed(2));
    push(section, t('reports.budget.expenses'), budget.expenses.toFixed(2));
    budget.byCategory.forEach(({ category, total }) => push(section, t(category), total.toFixed(2)));
  }
  if (taxes && showSection(options, ReportSection.Taxes)) {
    const section = t('reports.taxes.title');
    push(section, t('reports.taxes.income'), taxes.income.toFixed(2));
    push(section, t('reports.taxes.tax'), taxes.tax.toFixed(2));
    push(section, t('reports.taxes.paid'), taxes.paid.toFixed(2));
    push(section, t('reports.taxes.unpaid'), taxes.unpaid.toFixed(2));
  }
  if (notes && showSection(options, ReportSection.Notes)) {
    const section = t('reports.notes.title');
    notes.created.forEach((note) => push(section, note.title, formatDateString(note.date)));
    notes.updated.forEach((note) => push(section, note.title, formatDateString(note.date)));
  }

  return { headers: headers.map(escapeCsvCell), rows };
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
    case ReportFormat.Csv: {
      const { headers, rows } = csvTable(report, options, t);
      downloadCsv(`${base}.csv`, headers, rows);
      return;
    }
    default:
      printReport(report, options, t);
  }
};

// #endregion
