import { formatDuration } from '@/utils/duration';
import { formatDateString } from '@/modules/tasks/dateUtils';
import { moneyUAH } from '@/modules/budget/utils';
import {
  REPORT_FIELD_LABEL_KEY,
  REPORT_SCOPE_LABEL_KEY,
  ReportField,
  ReportLayout,
  ReportSection,
  ReportTaskState,
  TASK_COLUMN_FIELDS,
} from './types';
import type { ReportData, ReportExport, ReportOptions, ReportSummaryTile, ReportTaskRow } from './types';
import { rangeLabel } from './utils';

// #region Types

export type Translate = (key: string, params?: Record<string, string | number>) => string;

// #endregion

// #region Constants

export const TASK_STATUS_KEY: Record<ReportTaskRow['state'], string> = {
  [ReportTaskState.Completed]: 'reports.tasks.completed',
  [ReportTaskState.Open]: 'reports.tasks.open',
  [ReportTaskState.Overdue]: 'reports.tasks.overdue',
};

// #endregion

// #region Internal helpers

const escapeCell = (value: string): string => value.replace(/\|/g, '\\|').replace(/\n/g, ' ');

const mdTable = (headers: string[], rows: string[][]): string[] => [
  `| ${headers.map(escapeCell).join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((cells) => `| ${cells.map(escapeCell).join(' | ')} |`),
];

const subtaskText = (row: ReportTaskRow): string =>
  row.subtasks.map((subtask) => `${subtask.isCompleted ? '✓' : '○'} ${subtask.title}`).join('; ');

// #endregion

// #region Public API

export const showSection = (options: ReportOptions, section: ReportSection): boolean =>
  options.sections[section];

export const taskColumns = (options: ReportOptions): ReportField[] =>
  TASK_COLUMN_FIELDS.filter((field) => options.fields[field]);

export const taskCell = (row: ReportTaskRow, field: ReportField, t: Translate): string => {
  switch (field) {
    case ReportField.Status:
      return t(TASK_STATUS_KEY[row.state]);
    case ReportField.Project:
      return row.projectNames.join(', ');
    case ReportField.Date: {
      const date = row.state === ReportTaskState.Completed ? row.completedAt : row.dueDate;
      return date ? formatDateString(date) : '';
    }
    case ReportField.Steps:
      return row.subtasks.length > 0 ? `${row.subtasksDone}/${row.subtasks.length}` : '';
    case ReportField.Time:
      return row.loggedMinutes > 0 ? formatDuration(row.loggedMinutes) : '';
    case ReportField.Estimate:
      return row.estimatedMinutes > 0 ? formatDuration(row.estimatedMinutes) : '';
    default:
      return '';
  }
};

export const fieldLabel = (field: ReportField, t: Translate): string => t(REPORT_FIELD_LABEL_KEY[field]);

export const summaryTiles = (report: ReportData, options: ReportOptions, t: Translate): ReportSummaryTile[] => {
  const tiles: ReportSummaryTile[] = [];
  const { tasks, budget, habits, notes, taxes } = report;
  if (tasks && showSection(options, ReportSection.Tasks)) {
    tiles.push(
      { key: 'completed', label: t('reports.summary.completed'), value: String(tasks.completed.length), tone: 'text-magy-lime-text' },
      { key: 'open', label: t('reports.summary.open'), value: String(tasks.open.length), tone: 'text-magy-teal-text' },
      { key: 'overdue', label: t('reports.summary.overdue'), value: String(tasks.overdue.length), tone: 'text-magy-error-text' }
    );
    if (options.fields[ReportField.Steps]) {
      tiles.push({ key: 'subtasks', label: t('reports.summary.subtasks'), value: `${tasks.subtasksDone}/${tasks.subtasksTotal}`, tone: 'text-magy-violet-text' });
    }
    if (options.fields[ReportField.Time]) {
      tiles.push({ key: 'time', label: t('reports.summary.time'), value: formatDuration(tasks.loggedMinutes), tone: 'text-magy-text' });
    }
  }
  if (habits && habits.length > 0 && showSection(options, ReportSection.Habits)) {
    const rate = Math.round(habits.reduce((sum, habit) => sum + habit.rate, 0) / habits.length);
    tiles.push({ key: 'habits', label: t('reports.summary.habits'), value: `${rate}%`, tone: 'text-magy-teal-text' });
  }
  if (notes && showSection(options, ReportSection.Notes)) {
    tiles.push({ key: 'notes', label: t('reports.summary.notes'), value: String(notes.created.length + notes.updated.length), tone: 'text-magy-text' });
  }
  if (taxes && showSection(options, ReportSection.Taxes)) {
    tiles.push({ key: 'taxes', label: t('reports.taxes.unpaid'), value: moneyUAH(taxes.unpaid), tone: 'text-magy-error-text' });
  }
  if (budget && showSection(options, ReportSection.Budget)) {
    tiles.push({
      key: 'net',
      label: t('reports.budget.net'),
      value: moneyUAH(budget.income - budget.expenses),
      tone: budget.income >= budget.expenses ? 'text-magy-lime-text' : 'text-magy-error-text',
    });
  }
  return tiles;
};

export const reportToMarkdown = (report: ReportData, options: ReportOptions, t: Translate): string => {
  const asTable = options.layout === ReportLayout.Table;
  const lines: string[] = [];
  const block = (title: string, level = 2) => lines.push('', `${'#'.repeat(level)} ${title}`, '');
  const pairs = (rows: [string, string][]) => {
    if (asTable) lines.push(...mdTable([t('reports.csv.item'), t('reports.csv.value')], rows));
    else rows.forEach(([label, value]) => lines.push(`- ${label}: ${value}`));
  };

  lines.push(`# ${t('reports.title')}: ${report.subject || t(REPORT_SCOPE_LABEL_KEY[report.scope])}`);
  lines.push('', `**${t('reports.periodLabel')}:** ${rangeLabel(report.range)}`);

  if (showSection(options, ReportSection.Summary)) {
    const tiles = summaryTiles(report, options, t);
    if (tiles.length > 0) {
      block(t('reports.summary.title'));
      pairs(tiles.map((tile) => [tile.label, tile.value]));
    }
  }

  const { tasks, habits, goals, budget, taxes, notes } = report;
  if (tasks && showSection(options, ReportSection.Tasks)) {
    const columns = taskColumns(options);
    const withSubtasks = options.fields[ReportField.Subtasks];
    const group = (title: string, rows: ReportTaskRow[]) => {
      if (rows.length === 0) return;
      block(`${title} (${rows.length})`);
      if (asTable) {
        const headers = [t('reports.field.task'), ...columns.map((field) => fieldLabel(field, t))];
        if (withSubtasks) headers.push(fieldLabel(ReportField.Subtasks, t));
        lines.push(
          ...mdTable(
            headers,
            rows.map((row) => {
              const cells = [row.title, ...columns.map((field) => taskCell(row, field, t))];
              if (withSubtasks) cells.push(subtaskText(row));
              return cells;
            })
          )
        );
        return;
      }
      rows.forEach((row) => {
        const done = row.state === ReportTaskState.Completed;
        const meta = columns
          .filter((field) => field !== ReportField.Status)
          .map((field) => taskCell(row, field, t))
          .filter(Boolean);
        const status = options.fields[ReportField.Status] ? `[${done ? 'x' : ' '}] ` : '';
        lines.push(`- ${status}${row.title}${meta.length > 0 ? ` — ${meta.join(' · ')}` : ''}`);
        if (withSubtasks) {
          row.subtasks.forEach((subtask) => lines.push(`  - [${subtask.isCompleted ? 'x' : ' '}] ${subtask.title}`));
        }
      });
    };
    group(t('reports.tasks.completed'), tasks.completed);
    group(t('reports.tasks.overdue'), tasks.overdue);
    group(t('reports.tasks.open'), tasks.open);
  }

  if (tasks && tasks.timeByProject.length > 0 && showSection(options, ReportSection.Time)) {
    block(t('reports.time.title'));
    const rows = tasks.timeByProject.map(({ name, minutes }): [string, string] => [name, formatDuration(minutes)]);
    if (asTable) lines.push(...mdTable([t('reports.field.project'), t('reports.field.time')], rows));
    else pairs(rows);
  }

  if (habits && habits.length > 0 && showSection(options, ReportSection.Habits)) {
    block(t('reports.habits.title'));
    if (asTable) {
      lines.push(
        ...mdTable(
          [t('reports.habits.habit'), '%', t('reports.habits.done'), t('reports.habits.missed'), t('reports.habits.skipped')],
          habits.map((habit) => [habit.title, `${habit.rate}%`, String(habit.done), String(habit.missed), String(habit.skipped)])
        )
      );
    } else {
      habits.forEach((habit) => {
        lines.push(
          `- **${habit.title}** — ${habit.rate}% · ${t('reports.habits.counts', { done: habit.done, missed: habit.missed, skipped: habit.skipped })}`
        );
      });
    }
  }

  if (goals && goals.length > 0 && showSection(options, ReportSection.Goals)) {
    block(t('reports.goals.title'));
    const withDate = options.fields[ReportField.Date];
    const withMilestones = options.fields[ReportField.Subtasks];
    if (asTable) {
      const headers = [t('reports.goals.goal'), t('reports.goals.progress')];
      if (withDate) headers.push(t('reports.goals.deadlineLabel'));
      if (withMilestones) headers.push(t('reports.goals.milestones'));
      lines.push(
        ...mdTable(
          headers,
          goals.map((goal) => {
            const cells = [goal.title, `${goal.progress}%`];
            if (withDate) cells.push(goal.targetDate ? formatDateString(goal.targetDate) : '');
            if (withMilestones) {
              cells.push([...goal.milestonesDone.map((m) => `✓ ${m}`), ...goal.milestonesDue.map((m) => `○ ${m}`)].join('; '));
            }
            return cells;
          })
        )
      );
    } else {
      goals.forEach((goal) => {
        const deadline = withDate && goal.targetDate ? ` · ${formatDateString(goal.targetDate)}` : '';
        lines.push(`- **${goal.title}** — ${goal.progress}%${deadline}`);
        if (withMilestones) {
          goal.milestonesDone.forEach((title) => lines.push(`  - [x] ${title}`));
          goal.milestonesDue.forEach((title) => lines.push(`  - [ ] ${title}`));
        }
      });
    }
  }

  if (budget && showSection(options, ReportSection.Budget)) {
    block(t('reports.budget.title'));
    pairs([
      [t('reports.budget.income'), moneyUAH(budget.income)],
      [t('reports.budget.expenses'), moneyUAH(budget.expenses)],
      [t('reports.budget.net'), moneyUAH(budget.income - budget.expenses)],
    ]);
    if (budget.byCategory.length > 0) {
      block(t('reports.budget.categories'), 3);
      pairs(budget.byCategory.map(({ category, total }): [string, string] => [t(category), moneyUAH(total)]));
    }
  }

  if (taxes && showSection(options, ReportSection.Taxes)) {
    block(t('reports.taxes.title'));
    pairs([
      [t('reports.taxes.income'), moneyUAH(taxes.income)],
      [t('reports.taxes.tax'), moneyUAH(taxes.tax)],
      [t('reports.taxes.paid'), moneyUAH(taxes.paid)],
      [t('reports.taxes.unpaid'), moneyUAH(taxes.unpaid)],
    ]);
  }

  if (notes && notes.created.length + notes.updated.length > 0 && showSection(options, ReportSection.Notes)) {
    block(t('reports.notes.title'));
    const rows = [
      ...notes.created.map((note) => [note.title, formatDateString(note.date), t('reports.notes.created')]),
      ...notes.updated.map((note) => [note.title, formatDateString(note.date), t('reports.notes.updated')]),
    ];
    if (asTable) {
      lines.push(...mdTable([t('reports.notes.note'), t('reports.field.date'), t('reports.field.status')], rows));
    } else {
      rows.forEach(([title, date, kind]) => lines.push(`- ${title} — ${date} · ${kind}`));
    }
  }

  return `${lines.join('\n')}\n`;
};

export const reportForExport = (report: ReportData, options: ReportOptions): ReportExport => {
  const { fields } = options;
  const stripRow = (row: ReportTaskRow): Partial<ReportTaskRow> => ({
    id: row.id,
    title: row.title,
    ...(fields[ReportField.Status] && { state: row.state }),
    ...(fields[ReportField.Project] && { projectNames: row.projectNames }),
    ...(fields[ReportField.Date] && { dueDate: row.dueDate, completedAt: row.completedAt }),
    ...(fields[ReportField.Steps] && { subtasksDone: row.subtasksDone }),
    ...(fields[ReportField.Subtasks] && { subtasks: row.subtasks }),
    ...(fields[ReportField.Time] && { loggedMinutes: row.loggedMinutes }),
    ...(fields[ReportField.Estimate] && { estimatedMinutes: row.estimatedMinutes }),
  });
  const { tasks } = report;
  const tasksOut =
    tasks && showSection(options, ReportSection.Tasks)
      ? {
          completed: tasks.completed.map(stripRow),
          open: tasks.open.map(stripRow),
          overdue: tasks.overdue.map(stripRow),
        }
      : undefined;
  return {
    range: report.range,
    scope: report.scope,
    subject: report.subject,
    ...(tasksOut && { tasks: tasksOut }),
    ...(tasks && showSection(options, ReportSection.Time) && { timeByProject: tasks.timeByProject }),
    ...(showSection(options, ReportSection.Habits) && report.habits && { habits: report.habits }),
    ...(showSection(options, ReportSection.Goals) && report.goals && { goals: report.goals }),
    ...(showSection(options, ReportSection.Budget) && report.budget && { budget: report.budget }),
    ...(showSection(options, ReportSection.Taxes) && report.taxes && { taxes: report.taxes }),
    ...(showSection(options, ReportSection.Notes) && report.notes && { notes: report.notes }),
  };
};

// #endregion
