import { renderMarkdown } from '@/lib/markdown';
import { downloadCsv, downloadJson, downloadTextFile, escapeCsvCell } from '@/utils/download';
import { formatDuration } from '@/utils/duration';
import { REPORT_FILE_PREFIX, ReportFormat, ReportTaskState } from './types';
import type { ReportData, ReportTaskRow } from './types';
import { reportFileName, reportToMarkdown } from './utils';

// #region Types

type Translate = (key: string, params?: Record<string, string | number>) => string;

// #endregion

// #region Constants

const PRINT_STYLES = `
  body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #1f1f1f; margin: 32px; line-height: 1.5; }
  h1 { font-size: 22px; margin: 0 0 8px; }
  h2 { font-size: 16px; margin: 24px 0 8px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
  h3 { font-size: 14px; margin: 16px 0 6px; }
  ul { padding-left: 20px; margin: 4px 0; }
  li { margin: 2px 0; }
  input[type='checkbox'] { margin-right: 6px; }
  @page { margin: 16mm; }
`;

const CSV_HEADER_KEYS = [
  'reports.csv.section',
  'reports.csv.item',
  'reports.csv.status',
  'reports.csv.date',
  'reports.csv.details',
  'reports.csv.value',
];

const TASK_STATUS_KEY: Record<ReportTaskRow['state'], string> = {
  [ReportTaskState.Completed]: 'reports.tasks.completed',
  [ReportTaskState.Open]: 'reports.tasks.open',
  [ReportTaskState.Overdue]: 'reports.tasks.overdue',
};

// #endregion

// #region Internal helpers

const fileBase = (report: ReportData): string => `${REPORT_FILE_PREFIX}-${reportFileName(report.range)}`;

const csvRows = (report: ReportData, t: Translate): string[][] => {
  const rows: string[][] = [];
  const push = (cells: (string | number)[]) => rows.push(cells.map((cell) => escapeCsvCell(String(cell))));
  const { tasks, habits, goals, budget, taxes, notes } = report;

  if (tasks) {
    const section = t('reports.tasks.title');
    [...tasks.completed, ...tasks.overdue, ...tasks.open].forEach((row) => {
      const date = row.state === ReportTaskState.Completed ? row.completedAt : row.dueDate;
      push([
        section,
        row.title,
        t(TASK_STATUS_KEY[row.state]),
        date ?? '',
        row.projectNames.join(', '),
        row.loggedMinutes,
      ]);
      row.subtasks.forEach((subtask) => {
        push([
          t('reports.summary.subtasks'),
          `${row.title} › ${subtask.title}`,
          subtask.isCompleted ? t('reports.tasks.completed') : t('reports.tasks.open'),
          '',
          '',
          '',
        ]);
      });
    });
    tasks.timeByProject.forEach(({ name, minutes }) => {
      push([t('reports.time.title'), name, '', '', formatDuration(minutes), minutes]);
    });
  }

  habits?.forEach((habit) => {
    push([
      t('reports.habits.title'),
      habit.title,
      `${habit.rate}%`,
      '',
      t('reports.habits.counts', { done: habit.done, missed: habit.missed, skipped: habit.skipped }),
      habit.done,
    ]);
  });

  goals?.forEach((goal) => {
    push([t('reports.goals.title'), goal.title, `${goal.progress}%`, goal.targetDate ?? '', '', goal.progress]);
  });

  if (budget) {
    const section = t('reports.budget.title');
    push([section, t('reports.budget.income'), '', '', '', budget.income.toFixed(2)]);
    push([section, t('reports.budget.expenses'), '', '', '', budget.expenses.toFixed(2)]);
    budget.byCategory.forEach(({ category, total }) => {
      push([section, t(category), '', '', t('reports.budget.categories'), total.toFixed(2)]);
    });
  }

  if (taxes) {
    const section = t('reports.taxes.title');
    push([section, t('reports.taxes.income'), '', '', '', taxes.income.toFixed(2)]);
    push([section, t('reports.taxes.tax'), '', '', '', taxes.tax.toFixed(2)]);
    push([section, t('reports.taxes.paid'), '', '', '', taxes.paid.toFixed(2)]);
    push([section, t('reports.taxes.unpaid'), '', '', '', taxes.unpaid.toFixed(2)]);
  }

  if (notes) {
    notes.created.forEach((note) => push([t('reports.notes.title'), note.title, t('reports.notes.created'), note.date, '', '']));
    notes.updated.forEach((note) => push([t('reports.notes.title'), note.title, t('reports.notes.updated'), note.date, '', '']));
  }

  return rows;
};

const printReport = (report: ReportData, t: Translate): void => {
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
    `<!doctype html><html><head><meta charset="utf-8"><title>${fileBase(report)}</title><style>${PRINT_STYLES}</style></head><body>${renderMarkdown(reportToMarkdown(report, t))}</body></html>`
  );
  doc.close();
  win.addEventListener('afterprint', () => frame.remove(), { once: true });
  win.focus();
  win.print();
};

// #endregion

// #region Public API

export const exportReport = (report: ReportData, format: ReportFormat, t: Translate): void => {
  const base = fileBase(report);
  switch (format) {
    case ReportFormat.Markdown:
      downloadTextFile(`${base}.md`, reportToMarkdown(report, t), 'text/markdown;charset=utf-8');
      return;
    case ReportFormat.Json:
      downloadJson(`${base}.json`, report);
      return;
    case ReportFormat.Csv:
      downloadCsv(`${base}.csv`, CSV_HEADER_KEYS.map((key) => escapeCsvCell(t(key))), csvRows(report, t));
      return;
    default:
      printReport(report, t);
  }
};

// #endregion
