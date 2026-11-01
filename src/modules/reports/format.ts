import { formatDuration } from '@/utils/duration';
import { currentLocale, formatDateString } from '@/modules/tasks/dateUtils';
import { categoryLabel, moneyUAH } from '@/modules/budget/utils';
import {
  HABIT_TABLE_COLUMNS,
  REPORT_SCOPE_LABEL_KEY,
  REPORT_SECTION_LABEL_KEY,
  ReportColumn,
  ReportLayout,
  ReportSection,
  ReportTaskState,
  TASK_TABLE_COLUMNS,
  columnLabelKey,
} from './types';
import type {
  ReportBudget,
  ReportData,
  ReportExport,
  ReportHabitRow,
  ReportOptions,
  ReportSummaryTile,
  ReportTable,
  ReportTaskRow,
  ReportTaxes,
  ReportWorkDay,
  ReportWorkEntry,
  ReportWorkLog,
} from './types';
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

const milestoneText = (done: string[], due: string[]): string =>
  [...done.map((title) => `✓ ${title}`), ...due.map((title) => `○ ${title}`)].join('; ');

const pickColumns = (options: ReportOptions, columns: ReportColumn[]): ReportColumn[] =>
  columns.filter((column) => options.columns[column]);

// #endregion

// #region Public API

export const showSection = (options: ReportOptions, section: ReportSection): boolean =>
  options.sections[section];

export const isOn = (options: ReportOptions, column: ReportColumn): boolean => options.columns[column];

export const columnLabel = (column: ReportColumn, t: Translate): string => t(columnLabelKey(column));

export const taskColumns = (options: ReportOptions): ReportColumn[] => pickColumns(options, TASK_TABLE_COLUMNS);

export const habitColumns = (options: ReportOptions): ReportColumn[] => pickColumns(options, HABIT_TABLE_COLUMNS);

export const taskCell = (row: ReportTaskRow, column: ReportColumn, t: Translate): string => {
  switch (column) {
    case ReportColumn.TaskStatus:
      return t(TASK_STATUS_KEY[row.state]);
    case ReportColumn.TaskProject:
      return row.projectNames.join(', ');
    case ReportColumn.TaskDate: {
      const date = row.dueDate ?? row.completedAt;
      return date ? formatDateString(date) : '';
    }
    case ReportColumn.TaskCompletedOn:
      return row.completedAt && row.completedAt !== row.dueDate
        ? t('reports.tasks.completedOn', { date: formatDateString(row.completedAt) })
        : '';
    case ReportColumn.TaskSteps:
      return row.subtasks.length > 0 ? `${row.subtasksDone}/${row.subtasks.length}` : '';
    case ReportColumn.TaskTime:
      return row.loggedMinutes > 0 ? formatDuration(row.loggedMinutes) : '';
    case ReportColumn.TaskEstimate:
      return row.estimatedMinutes > 0 ? formatDuration(row.estimatedMinutes) : '';
    default:
      return '';
  }
};

export const habitCell = (habit: ReportHabitRow, column: ReportColumn): string => {
  switch (column) {
    case ReportColumn.HabitRate:
      return `${habit.rate}%`;
    case ReportColumn.HabitDone:
      return String(habit.done);
    case ReportColumn.HabitMissed:
      return String(habit.missed);
    case ReportColumn.HabitSkipped:
      return String(habit.skipped);
    case ReportColumn.HabitPending:
      return String(habit.pending);
    case ReportColumn.HabitStreak:
      return habit.streak > 0 ? `🔥 ${habit.streak}` : '';
    default:
      return '';
  }
};

export const workEntryText = (entry: ReportWorkEntry): string =>
  entry.minutes > 0 ? `${entry.title} — ${formatDuration(entry.minutes)}` : entry.title;

export const workDayLabel = (date: string): string => {
  const weekday = new Date(`${date}T00:00:00`).toLocaleDateString(currentLocale(), { weekday: 'short' });
  return `${formatDateString(date)}, ${weekday}`;
};

export const workDayEntries = (day: ReportWorkDay, options: ReportOptions): ReportWorkEntry[] =>
  isOn(options, ReportColumn.WorkUntimed) ? day.entries : day.entries.filter((entry) => entry.minutes > 0);

export const showWorkTaskTitle = (work: ReportWorkLog): boolean =>
  new Set(work.days.map((day) => day.title)).size > 1;

export const timeShare = (minutes: number, total: number): string =>
  total > 0 ? `${Math.round((minutes / total) * 100)}%` : '';

export const summaryTiles = (report: ReportData, options: ReportOptions, t: Translate): ReportSummaryTile[] => {
  const tiles: ReportSummaryTile[] = [];
  const on = (column: ReportColumn) => isOn(options, column);
  const { tasks, work, budget, habits, notes, taxes } = report;
  if (tasks) {
    if (on(ReportColumn.SummaryCompleted)) {
      tiles.push({ key: 'completed', label: t('reports.summary.completed'), value: String(tasks.completed.length), tone: 'text-magy-lime-text' });
    }
    if (on(ReportColumn.SummaryOpen)) {
      tiles.push({ key: 'open', label: t('reports.summary.open'), value: String(tasks.open.length), tone: 'text-magy-teal-text' });
    }
    if (on(ReportColumn.SummaryOverdue)) {
      tiles.push({ key: 'overdue', label: t('reports.summary.overdue'), value: String(tasks.overdue.length), tone: 'text-magy-error-text' });
    }
    if (on(ReportColumn.SummaryOnTime) && tasks.onTime + tasks.late > 0) {
      const rate = Math.round((tasks.onTime / (tasks.onTime + tasks.late)) * 100);
      tiles.push({ key: 'onTime', label: t('reports.summary.onTime'), value: `${rate}%`, tone: 'text-magy-teal-text' });
    }
    if (on(ReportColumn.SummarySteps)) {
      tiles.push({ key: 'subtasks', label: t('reports.summary.subtasks'), value: `${tasks.subtasksDone}/${tasks.subtasksTotal}`, tone: 'text-magy-violet-text' });
    }
    if (on(ReportColumn.SummaryTime) && tasks.loggedMinutes > 0) {
      tiles.push({ key: 'time', label: t('reports.summary.time'), value: formatDuration(tasks.loggedMinutes), tone: 'text-magy-text' });
    }
  }
  if (work && work.minutes > 0 && on(ReportColumn.SummaryWork)) {
    tiles.push({ key: 'work', label: t('reports.summary.work'), value: formatDuration(work.minutes), tone: 'text-magy-lime-text' });
  }
  if (habits && habits.length > 0 && on(ReportColumn.SummaryHabits)) {
    const rate = Math.round(habits.reduce((sum, habit) => sum + habit.rate, 0) / habits.length);
    tiles.push({ key: 'habits', label: t('reports.summary.habits'), value: `${rate}%`, tone: 'text-magy-teal-text' });
  }
  if (notes && on(ReportColumn.SummaryNotes)) {
    tiles.push({ key: 'notes', label: t('reports.summary.notes'), value: String(notes.created.length + notes.updated.length), tone: 'text-magy-text' });
  }
  if (taxes && on(ReportColumn.SummaryTaxes)) {
    tiles.push({ key: 'taxes', label: t('reports.taxes.unpaid'), value: moneyUAH(taxes.unpaid), tone: 'text-magy-error-text' });
  }
  if (budget && on(ReportColumn.SummaryNet)) {
    tiles.push({
      key: 'net',
      label: t('reports.budget.net'),
      value: moneyUAH(budget.income - budget.expenses),
      tone: budget.income >= budget.expenses ? 'text-magy-lime-text' : 'text-magy-error-text',
    });
  }
  return tiles;
};

export const budgetRows = (budget: ReportBudget | undefined, options: ReportOptions, t: Translate): [string, string][] => {
  if (!budget) return [];
  const rows: [string, string][] = [];
  if (isOn(options, ReportColumn.BudgetIncome)) rows.push([t('reports.budget.income'), moneyUAH(budget.income)]);
  if (isOn(options, ReportColumn.BudgetExpenses)) rows.push([t('reports.budget.expenses'), moneyUAH(budget.expenses)]);
  if (isOn(options, ReportColumn.BudgetNet)) rows.push([t('reports.budget.net'), moneyUAH(budget.income - budget.expenses)]);
  return rows;
};

export const taxRows = (taxes: ReportTaxes | undefined, options: ReportOptions, t: Translate): [string, string][] => {
  if (!taxes) return [];
  const rows: [string, string][] = [];
  if (isOn(options, ReportColumn.TaxIncome)) rows.push([t('reports.taxes.income'), moneyUAH(taxes.income)]);
  if (isOn(options, ReportColumn.TaxTax)) rows.push([t('reports.taxes.tax'), moneyUAH(taxes.tax)]);
  if (isOn(options, ReportColumn.TaxPaid)) rows.push([t('reports.taxes.paid'), moneyUAH(taxes.paid)]);
  if (isOn(options, ReportColumn.TaxUnpaid)) rows.push([t('reports.taxes.unpaid'), moneyUAH(taxes.unpaid)]);
  return rows;
};

export const reportTables = (report: ReportData, options: ReportOptions, t: Translate): ReportTable[] => {
  const tables: ReportTable[] = [];
  const add = (section: ReportSection, title: string, headers: string[], rows: string[][]) => {
    if (rows.length > 0 && headers.length > 0) tables.push({ section, title, headers, rows });
  };
  const pairHeaders = [t('reports.csv.item'), t('reports.csv.value')];
  const { tasks, work, habits, goals, budget, notes } = report;

  if (showSection(options, ReportSection.Summary)) {
    add(
      ReportSection.Summary,
      '',
      pairHeaders,
      summaryTiles(report, options, t).map((tile) => [tile.label, tile.value])
    );
  }

  if (tasks && showSection(options, ReportSection.Tasks)) {
    const columns = taskColumns(options);
    const withSubtasks = isOn(options, ReportColumn.TaskSubtasks);
    const headers = [
      t('reports.field.task'),
      ...columns.map((column) => columnLabel(column, t)),
      ...(withSubtasks ? [columnLabel(ReportColumn.TaskSubtasks, t)] : []),
    ];
    const group = (title: string, rows: ReportTaskRow[]) =>
      add(
        ReportSection.Tasks,
        `${title} (${rows.length})`,
        headers,
        rows.map((row) => [
          row.title,
          ...columns.map((column) => taskCell(row, column, t)),
          ...(withSubtasks ? [subtaskText(row)] : []),
        ])
      );
    group(t('reports.tasks.completed'), tasks.completed);
    group(t('reports.tasks.overdue'), tasks.overdue);
    group(t('reports.tasks.open'), tasks.open);
  }

  if (work && showSection(options, ReportSection.Work)) {
    const withTask = showWorkTaskTitle(work);
    if (isOn(options, ReportColumn.WorkDays)) {
      add(
        ReportSection.Work,
        t('reports.work.byDay'),
        [
          t('reports.field.date'),
          ...(withTask ? [t('reports.field.task')] : []),
          t('reports.work.done'),
          t('reports.field.time'),
        ],
        work.days.map((day) => [
          workDayLabel(day.date),
          ...(withTask ? [day.title] : []),
          workDayEntries(day, options).map(workEntryText).join('; '),
          formatDuration(day.minutes),
        ])
      );
    }
    if (isOn(options, ReportColumn.WorkItems)) {
      add(
        ReportSection.Work,
        t('reports.work.byItem'),
        [t('reports.field.task'), t('reports.field.time'), t('reports.work.daysCount'), columnLabel(ReportColumn.TimeShare, t)],
        work.items.map((item) => [
          item.title,
          formatDuration(item.minutes),
          String(item.days),
          timeShare(item.minutes, work.minutes),
        ])
      );
    }
    add(ReportSection.Work, '', pairHeaders, [[t('reports.work.total'), formatDuration(work.minutes)]]);
  }

  if (tasks && showSection(options, ReportSection.Time)) {
    const withShare = isOn(options, ReportColumn.TimeShare);
    add(
      ReportSection.Time,
      '',
      [t('reports.field.project'), t('reports.field.time'), ...(withShare ? [columnLabel(ReportColumn.TimeShare, t)] : [])],
      tasks.timeByProject.map(({ name, minutes }) => [
        name,
        formatDuration(minutes),
        ...(withShare ? [timeShare(minutes, tasks.loggedMinutes)] : []),
      ])
    );
  }

  if (habits && showSection(options, ReportSection.Habits)) {
    const columns = habitColumns(options);
    add(
      ReportSection.Habits,
      '',
      [t('reports.habits.habit'), ...columns.map((column) => columnLabel(column, t))],
      habits.map((habit) => [habit.title, ...columns.map((column) => habitCell(habit, column))])
    );
  }

  if (goals && showSection(options, ReportSection.Goals)) {
    const withProgress = isOn(options, ReportColumn.GoalProgress);
    const withDeadline = isOn(options, ReportColumn.GoalDeadline);
    const withMilestones = isOn(options, ReportColumn.GoalMilestones);
    add(
      ReportSection.Goals,
      '',
      [
        t('reports.goals.goal'),
        ...(withProgress ? [columnLabel(ReportColumn.GoalProgress, t)] : []),
        ...(withDeadline ? [columnLabel(ReportColumn.GoalDeadline, t)] : []),
        ...(withMilestones ? [columnLabel(ReportColumn.GoalMilestones, t)] : []),
      ],
      goals.map((goal) => [
        goal.title,
        ...(withProgress ? [`${goal.progress}%`] : []),
        ...(withDeadline ? [goal.targetDate ? formatDateString(goal.targetDate) : ''] : []),
        ...(withMilestones ? [milestoneText(goal.milestonesDone, goal.milestonesDue)] : []),
      ])
    );
  }

  if (budget && showSection(options, ReportSection.Budget)) {
    add(ReportSection.Budget, '', pairHeaders, budgetRows(budget, options, t));
    if (isOn(options, ReportColumn.BudgetCategories)) {
      add(
        ReportSection.Budget,
        t('reports.budget.categories'),
        [t('reports.budget.category'), t('reports.budget.amount')],
        budget.byCategory.map(({ category, total }) => [categoryLabel(category, t), moneyUAH(total)])
      );
    }
  }

  if (showSection(options, ReportSection.Taxes)) {
    add(ReportSection.Taxes, '', pairHeaders, taxRows(report.taxes, options, t));
  }

  if (notes && showSection(options, ReportSection.Notes)) {
    const withDate = isOn(options, ReportColumn.NoteDate);
    const withCreated = isOn(options, ReportColumn.NoteCreated);
    const withUpdated = isOn(options, ReportColumn.NoteUpdated);
    const withKind = withCreated && withUpdated;
    const toRow = (kind: string) => (note: { title: string; date: string }) => [
      note.title,
      ...(withDate ? [formatDateString(note.date)] : []),
      ...(withKind ? [kind] : []),
    ];
    add(
      ReportSection.Notes,
      '',
      [t('reports.notes.note'), ...(withDate ? [t('reports.field.date')] : []), ...(withKind ? [t('reports.field.status')] : [])],
      [
        ...(withCreated ? notes.created.map(toRow(t('reports.notes.created'))) : []),
        ...(withUpdated ? notes.updated.map(toRow(t('reports.notes.updated'))) : []),
      ]
    );
  }

  return tables;
};

const listMarkdown = (report: ReportData, options: ReportOptions, t: Translate, lines: string[]) => {
  const block = (title: string, level = 2) => lines.push('', `${'#'.repeat(level)} ${title}`, '');
  const pairs = (rows: [string, string][]) => rows.forEach(([label, value]) => lines.push(`- ${label}: ${value}`));
  const section = (key: ReportSection) => t(REPORT_SECTION_LABEL_KEY[key]);
  const { tasks, work, habits, goals, budget, notes } = report;

  if (showSection(options, ReportSection.Summary)) {
    const tiles = summaryTiles(report, options, t);
    if (tiles.length > 0) {
      block(section(ReportSection.Summary));
      pairs(tiles.map((tile) => [tile.label, tile.value]));
    }
  }

  if (tasks && showSection(options, ReportSection.Tasks)) {
    const columns = taskColumns(options).filter((column) => column !== ReportColumn.TaskStatus);
    const withStatus = isOn(options, ReportColumn.TaskStatus);
    const withSubtasks = isOn(options, ReportColumn.TaskSubtasks);
    const group = (title: string, rows: ReportTaskRow[]) => {
      if (rows.length === 0) return;
      block(`${title} (${rows.length})`);
      rows.forEach((row) => {
        const meta = columns.map((column) => taskCell(row, column, t)).filter(Boolean);
        const status = withStatus ? `[${row.state === ReportTaskState.Completed ? 'x' : ' '}] ` : '';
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

  if (work && work.days.length > 0 && showSection(options, ReportSection.Work)) {
    block(`${section(ReportSection.Work)} — ${formatDuration(work.minutes)}`);
    const withTask = showWorkTaskTitle(work);
    if (isOn(options, ReportColumn.WorkDays)) {
      work.days.forEach((day) => {
        lines.push(`**${workDayLabel(day.date)}**${withTask ? ` · ${day.title}` : ''} — ${formatDuration(day.minutes)}`, '');
        workDayEntries(day, options).forEach((entry) => lines.push(`- ${workEntryText(entry)}`));
        lines.push('');
      });
    }
    if (isOn(options, ReportColumn.WorkItems) && work.items.length > 0) {
      block(t('reports.work.byItem'), 3);
      work.items.forEach((item) =>
        lines.push(
          `- ${item.title}: ${formatDuration(item.minutes)} (${t('reports.work.daysCount')}: ${item.days}, ${timeShare(item.minutes, work.minutes)})`
        )
      );
    }
  }

  if (tasks && tasks.timeByProject.length > 0 && showSection(options, ReportSection.Time)) {
    block(section(ReportSection.Time));
    const withShare = isOn(options, ReportColumn.TimeShare);
    tasks.timeByProject.forEach(({ name, minutes }) => {
      const share = withShare ? ` (${timeShare(minutes, tasks.loggedMinutes)})` : '';
      lines.push(`- ${name}: ${formatDuration(minutes)}${share}`);
    });
  }

  if (habits && habits.length > 0 && showSection(options, ReportSection.Habits)) {
    block(section(ReportSection.Habits));
    const columns = habitColumns(options);
    habits.forEach((habit) => {
      const meta = columns
        .map((column) => {
          const value = habitCell(habit, column);
          if (!value) return '';
          return column === ReportColumn.HabitRate || column === ReportColumn.HabitStreak
            ? value
            : `${columnLabel(column, t)}: ${value}`;
        })
        .filter(Boolean);
      lines.push(`- **${habit.title}**${meta.length > 0 ? ` — ${meta.join(' · ')}` : ''}`);
    });
  }

  if (goals && goals.length > 0 && showSection(options, ReportSection.Goals)) {
    block(section(ReportSection.Goals));
    goals.forEach((goal) => {
      const meta = [
        isOn(options, ReportColumn.GoalProgress) ? `${goal.progress}%` : '',
        isOn(options, ReportColumn.GoalDeadline) && goal.targetDate ? formatDateString(goal.targetDate) : '',
      ].filter(Boolean);
      lines.push(`- **${goal.title}**${meta.length > 0 ? ` — ${meta.join(' · ')}` : ''}`);
      if (isOn(options, ReportColumn.GoalMilestones)) {
        goal.milestonesDone.forEach((title) => lines.push(`  - [x] ${title}`));
        goal.milestonesDue.forEach((title) => lines.push(`  - [ ] ${title}`));
      }
    });
  }

  if (budget && showSection(options, ReportSection.Budget)) {
    block(section(ReportSection.Budget));
    pairs(budgetRows(budget, options, t));
    if (isOn(options, ReportColumn.BudgetCategories) && budget.byCategory.length > 0) {
      block(t('reports.budget.categories'), 3);
      pairs(budget.byCategory.map(({ category, total }): [string, string] => [categoryLabel(category, t), moneyUAH(total)]));
    }
  }

  const taxes = taxRows(report.taxes, options, t);
  if (taxes.length > 0 && showSection(options, ReportSection.Taxes)) {
    block(section(ReportSection.Taxes));
    pairs(taxes);
  }

  if (notes && showSection(options, ReportSection.Notes)) {
    const withDate = isOn(options, ReportColumn.NoteDate);
    const noteList = (title: string, rows: { title: string; date: string }[]) => {
      if (rows.length === 0) return;
      block(title, 3);
      rows.forEach((row) => lines.push(`- ${row.title}${withDate ? ` — ${formatDateString(row.date)}` : ''}`));
    };
    const created = isOn(options, ReportColumn.NoteCreated) ? notes.created : [];
    const updated = isOn(options, ReportColumn.NoteUpdated) ? notes.updated : [];
    if (created.length + updated.length > 0) {
      block(section(ReportSection.Notes));
      noteList(t('reports.notes.created'), created);
      noteList(t('reports.notes.updated'), updated);
    }
  }
};

export const reportToMarkdown = (report: ReportData, options: ReportOptions, t: Translate): string => {
  const lines: string[] = [];
  lines.push(`# ${t('reports.title')}: ${report.subject || t(REPORT_SCOPE_LABEL_KEY[report.scope])}`);
  lines.push('', `**${t('reports.periodLabel')}:** ${rangeLabel(report.range)}`);

  if (options.layout === ReportLayout.Table) {
    let currentSection: ReportSection | null = null;
    reportTables(report, options, t).forEach((table) => {
      if (table.section !== currentSection) {
        currentSection = table.section;
        lines.push('', `## ${t(REPORT_SECTION_LABEL_KEY[table.section])}`);
      }
      if (table.title) lines.push('', `### ${table.title}`);
      lines.push('', ...mdTable(table.headers, table.rows));
    });
  } else {
    listMarkdown(report, options, t, lines);
  }

  return `${lines.join('\n')}\n`;
};

export const reportForExport = (report: ReportData, options: ReportOptions): ReportExport => {
  const on = (column: ReportColumn) => isOn(options, column);
  const stripRow = (row: ReportTaskRow): Partial<ReportTaskRow> => ({
    id: row.id,
    title: row.title,
    ...(on(ReportColumn.TaskStatus) && { state: row.state }),
    ...(on(ReportColumn.TaskProject) && { projectNames: row.projectNames }),
    ...(on(ReportColumn.TaskDate) && { dueDate: row.dueDate }),
    ...(on(ReportColumn.TaskCompletedOn) && { completedAt: row.completedAt }),
    ...(on(ReportColumn.TaskSteps) && { subtasksDone: row.subtasksDone }),
    ...(on(ReportColumn.TaskSubtasks) && { subtasks: row.subtasks }),
    ...(on(ReportColumn.TaskTime) && { loggedMinutes: row.loggedMinutes }),
    ...(on(ReportColumn.TaskEstimate) && { estimatedMinutes: row.estimatedMinutes }),
  });
  const stripHabit = (habit: ReportHabitRow): Partial<ReportHabitRow> => ({
    id: habit.id,
    title: habit.title,
    ...(on(ReportColumn.HabitRate) && { rate: habit.rate }),
    ...(on(ReportColumn.HabitDone) && { done: habit.done }),
    ...(on(ReportColumn.HabitMissed) && { missed: habit.missed }),
    ...(on(ReportColumn.HabitSkipped) && { skipped: habit.skipped }),
    ...(on(ReportColumn.HabitPending) && { pending: habit.pending }),
    ...(on(ReportColumn.HabitStreak) && { streak: habit.streak }),
  });
  const { tasks, work, habits, goals, budget, taxes, notes } = report;

  return {
    range: report.range,
    scope: report.scope,
    subject: report.subject,
    ...(tasks &&
      showSection(options, ReportSection.Tasks) && {
        tasks: {
          completed: tasks.completed.map(stripRow),
          open: tasks.open.map(stripRow),
          overdue: tasks.overdue.map(stripRow),
        },
      }),
    ...(work &&
      showSection(options, ReportSection.Work) && {
        work: {
          minutes: work.minutes,
          ...(on(ReportColumn.WorkDays) && {
            days: work.days.map((day) => ({ ...day, entries: workDayEntries(day, options) })),
          }),
          ...(on(ReportColumn.WorkItems) && { items: work.items }),
        },
      }),
    ...(tasks && showSection(options, ReportSection.Time) && { timeByProject: tasks.timeByProject }),
    ...(habits && showSection(options, ReportSection.Habits) && { habits: habits.map(stripHabit) }),
    ...(goals &&
      showSection(options, ReportSection.Goals) && {
        goals: goals.map((goal) => ({
          id: goal.id,
          title: goal.title,
          ...(on(ReportColumn.GoalProgress) && { progress: goal.progress }),
          ...(on(ReportColumn.GoalDeadline) && { targetDate: goal.targetDate }),
          ...(on(ReportColumn.GoalMilestones) && {
            milestonesDone: goal.milestonesDone,
            milestonesDue: goal.milestonesDue,
          }),
        })),
      }),
    ...(budget &&
      showSection(options, ReportSection.Budget) && {
        budget: {
          ...(on(ReportColumn.BudgetIncome) && { income: budget.income }),
          ...(on(ReportColumn.BudgetExpenses) && { expenses: budget.expenses }),
          ...(on(ReportColumn.BudgetNet) && { net: budget.income - budget.expenses }),
          ...(on(ReportColumn.BudgetCategories) && { byCategory: budget.byCategory }),
        },
      }),
    ...(taxes &&
      showSection(options, ReportSection.Taxes) && {
        taxes: {
          ...(on(ReportColumn.TaxIncome) && { income: taxes.income }),
          ...(on(ReportColumn.TaxTax) && { tax: taxes.tax }),
          ...(on(ReportColumn.TaxPaid) && { paid: taxes.paid }),
          ...(on(ReportColumn.TaxUnpaid) && { unpaid: taxes.unpaid }),
        },
      }),
    ...(notes &&
      showSection(options, ReportSection.Notes) && {
        notes: {
          ...(on(ReportColumn.NoteCreated) && { created: notes.created }),
          ...(on(ReportColumn.NoteUpdated) && { updated: notes.updated }),
        },
      }),
  };
};

// #endregion
