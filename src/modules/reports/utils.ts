import type { Goal, Note, TaxEntry, Transaction, Wallet } from '@/types';
import type { Project } from '@/modules/projects/types';
import { getTaskProjectIds, type Task } from '@/modules/tasks/types';
import { addDays, formatDateString, startOfWeek, toDateString } from '@/modules/tasks/dateUtils';
import { goalProgress } from '@/lib/progress';
import { inUAH, isTransfer } from '@/modules/budget/utils';
import type { ExchangeRates } from '@/modules/budget/store/useBudgetStore';
import type { DateRange } from '@/utils/dateRange';
import {
  HABIT_TYPE,
  LAST_30_DAYS_OFFSET,
  MINUTES_PER_HOUR,
  NOTE_TITLE_MAX,
  ReportPeriod,
  ReportScope,
  ReportTaskState,
  WORK_MINUTE_UNIT,
  WORK_TIME_PATTERN,
} from './types';
import type {
  ReportBudget,
  ReportData,
  ReportGoalRow,
  ReportHabitRow,
  ReportNoteRow,
  ReportNotes,
  ReportSelection,
  ReportTaskRow,
  ReportTasks,
  ReportTaxes,
  ReportWorkDay,
  ReportWorkEntry,
  ReportWorkLog,
} from './types';

// #region Types

export interface ReportSources {
  tasks: Task[];
  projects: Project[];
  goals: Goal[];
  transactions: Transaction[];
  wallets: Wallet[];
  rates: ExchangeRates;
  notes: Note[];
  taxEntries: TaxEntry[];
  includeGoals: boolean;
  includeBudget: boolean;
  includeNotes: boolean;
  noProjectLabel: string;
  untitledNoteLabel: string;
}

// #endregion

// #region Internal helpers

const inRange = (day: string | undefined, range: DateRange): boolean =>
  !!day && day >= range.from && day <= range.to;

const dayOf = (iso: string): string => iso.slice(0, 10);

const deadlineOf = (task: Task): string | undefined =>
  task.dueDate ?? (task.completedAt ? dayOf(task.completedAt) : undefined);

const tasksInScope = (tasks: Task[], selection: ReportSelection, goals: Goal[]): Task[] => {
  const { scope, targetId } = selection;
  if (scope === ReportScope.All) return tasks;
  if (scope === ReportScope.Project) {
    return tasks.filter((task) => getTaskProjectIds(task).includes(targetId));
  }
  if (scope === ReportScope.Goal) {
    const projectIds = goals.find((goal) => goal.id === targetId)?.projectIds ?? [];
    return tasks.filter((task) => getTaskProjectIds(task).some((id) => projectIds.includes(id)));
  }
  if (scope === ReportScope.Task) {
    const target = tasks.find((task) => task.id === targetId);
    if (!target) return [];
    if (!target.seriesId) return [target];
    return tasks.filter((task) => task.seriesId === target.seriesId);
  }
  return [];
};

const byDeadline = (a: ReportTaskRow, b: ReportTaskRow) =>
  (a.dueDate ?? a.completedAt ?? '').localeCompare(b.dueDate ?? b.completedAt ?? '') ||
  a.title.localeCompare(b.title);

const buildTasks = (
  scoped: Task[],
  range: DateRange,
  today: string,
  projects: Project[],
  noProjectLabel: string,
  habitRows: boolean
): ReportTasks => {
  const projectName = new Map(projects.map((project) => [project.id, project.name]));
  const seenLogs = new Set<string>();
  const timeByProject = new Map<string, number>();
  const result: ReportTasks = {
    completed: [],
    open: [],
    overdue: [],
    subtasksDone: 0,
    subtasksTotal: 0,
    loggedMinutes: 0,
    onTime: 0,
    late: 0,
    timeByProject: [],
  };

  scoped.forEach((task) => {
    let logged = 0;
    (task.timeLog ?? []).forEach((entry) => {
      const key = `${task.seriesId ?? task.id}:${entry.at}:${entry.minutes}`;
      if (seenLogs.has(key) || !inRange(dayOf(entry.at), range)) return;
      seenLogs.add(key);
      logged += entry.minutes;
    });

    const completed = task.isCompleted && inRange(deadlineOf(task), range);
    const active = !task.isCompleted && !task.skipped && !task.isArchived;
    const dueInRange = active && inRange(task.dueDate, range);
    if (!completed && !dueInRange && logged === 0) return;

    const names = getTaskProjectIds(task)
      .map((id) => projectName.get(id))
      .filter((name): name is string => !!name);
    if (logged > 0) {
      result.loggedMinutes += logged;
      (names.length > 0 ? names : [noProjectLabel]).forEach((name) => {
        timeByProject.set(name, (timeByProject.get(name) ?? 0) + logged);
      });
    }

    if (!completed && !active) return;
    if (!habitRows && task.type === HABIT_TYPE) return;
    const state = completed
      ? ReportTaskState.Completed
      : task.dueDate && task.dueDate < today
        ? ReportTaskState.Overdue
        : ReportTaskState.Open;

    const subtasks = [...task.subtasks].sort((a, b) => a.order - b.order);
    const subtasksDone = subtasks.filter((subtask) => subtask.isCompleted).length;
    result.subtasksDone += subtasksDone;
    result.subtasksTotal += subtasks.length;

    const completedDay = task.completedAt ? dayOf(task.completedAt) : undefined;
    if (completed && task.dueDate && completedDay) {
      if (completedDay > task.dueDate) result.late += 1;
      else result.onTime += 1;
    }

    const row: ReportTaskRow = {
      id: task.id,
      title: task.title,
      projectNames: names,
      state,
      dueDate: task.dueDate,
      completedAt: completedDay,
      subtasks,
      subtasksDone,
      loggedMinutes: logged,
      estimatedMinutes: task.estimatedMinutes ?? 0,
    };
    if (state === ReportTaskState.Completed) result.completed.push(row);
    else if (state === ReportTaskState.Overdue) result.overdue.push(row);
    else result.open.push(row);
  });

  result.completed.sort(byDeadline);
  result.open.sort(byDeadline);
  result.overdue.sort(byDeadline);
  result.timeByProject = [...timeByProject.entries()]
    .map(([name, minutes]) => ({ name, minutes }))
    .sort((a, b) => b.minutes - a.minutes);
  return result;
};

const parseWorkEntry = (title: string): ReportWorkEntry => {
  const match = title.match(WORK_TIME_PATTERN);
  if (!match) return { title: title.trim(), minutes: 0 };
  const value = Number(match[1].replace(',', '.'));
  const minutes = WORK_MINUTE_UNIT.test(match[2]) ? value : value * MINUTES_PER_HOUR;
  return { title: title.slice(0, match.index).trim(), minutes: Math.round(minutes) };
};

const buildWork = (scoped: Task[], range: DateRange): ReportWorkLog => {
  const days: ReportWorkDay[] = [];
  const items = new Map<string, { title: string; minutes: number; dates: Set<string> }>();
  scoped.forEach((task) => {
    const date = deadlineOf(task);
    if (task.skipped || !date || !inRange(date, range)) return;
    const entries = [...task.subtasks]
      .sort((a, b) => a.order - b.order)
      .filter((subtask) => subtask.isCompleted)
      .map((subtask) => parseWorkEntry(subtask.title));
    const minutes = entries.reduce((sum, entry) => sum + entry.minutes, 0);
    if (minutes === 0) return;
    days.push({ id: task.id, date, title: task.title, entries, minutes });
    entries.forEach((entry) => {
      if (entry.minutes === 0) return;
      const key = entry.title.toLocaleLowerCase();
      const item = items.get(key) ?? { title: entry.title, minutes: 0, dates: new Set<string>() };
      item.minutes += entry.minutes;
      item.dates.add(date);
      items.set(key, item);
    });
  });
  return {
    days: days.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title)),
    items: [...items.values()]
      .map(({ title, minutes, dates }) => ({ title, minutes, days: dates.size }))
      .sort((a, b) => b.minutes - a.minutes || a.title.localeCompare(b.title)),
    minutes: days.reduce((sum, day) => sum + day.minutes, 0),
  };
};

const buildGoals = (goals: Goal[], tasks: Task[], range: DateRange): ReportGoalRow[] => {
  const tasksByProject = (projectId: string) =>
    tasks.filter((task) => getTaskProjectIds(task).includes(projectId));
  return goals.map((goal) => {
    const milestones = goal.milestones ?? [];
    return {
      id: goal.id,
      title: goal.title,
      progress: goalProgress(goal.projectIds, tasksByProject),
      targetDate: goal.targetDate,
      milestonesDone: milestones
        .filter((milestone) => milestone.isCompleted && inRange(milestone.completedAt?.slice(0, 10), range))
        .map((milestone) => milestone.title),
      milestonesDue: milestones
        .filter((milestone) => !milestone.isCompleted && inRange(milestone.targetDate, range))
        .map((milestone) => milestone.title),
    };
  });
};

const buildBudget = (
  transactions: Transaction[],
  wallets: Wallet[],
  rates: ExchangeRates,
  range: DateRange
): ReportBudget => {
  const byCategory = new Map<string, number>();
  const budget: ReportBudget = { income: 0, expenses: 0, count: 0, byCategory: [] };
  transactions.forEach((transaction) => {
    if (isTransfer(transaction) || !inRange(dayOf(transaction.at), range)) return;
    const amount = inUAH(transaction, wallets, rates);
    budget.count += 1;
    if (transaction.amount >= 0) {
      budget.income += amount;
      return;
    }
    budget.expenses += amount;
    byCategory.set(transaction.category, (byCategory.get(transaction.category) ?? 0) + amount);
  });
  budget.byCategory = [...byCategory.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
  return budget;
};

const buildHabits = (tasks: Task[], range: DateRange, today: string): ReportHabitRow[] => {
  const series = new Map<string, Task[]>();
  tasks.forEach((task) => {
    if (task.type !== HABIT_TYPE || !inRange(task.dueDate, range)) return;
    const key = task.seriesId ?? task.id;
    const group = series.get(key);
    if (group) group.push(task);
    else series.set(key, [task]);
  });

  return [...series.entries()]
    .map(([id, occurrences]) => {
      let done = 0;
      let skipped = 0;
      let missed = 0;
      let pending = 0;
      occurrences.forEach((task) => {
        if (task.isCompleted) done += 1;
        else if (task.skipped) skipped += 1;
        else if ((task.dueDate ?? '') < today) missed += 1;
        else pending += 1;
      });
      const counted = done + missed;
      return {
        id,
        title: occurrences[0].title,
        done,
        skipped,
        missed,
        pending,
        rate: counted === 0 ? 0 : Math.round((done / counted) * 100),
        streak: Math.max(0, ...occurrences.map((task) => task.streak ?? 0)),
      };
    })
    .sort((a, b) => b.rate - a.rate || a.title.localeCompare(b.title));
};

const noteTitle = (note: Note, fallback: string): string => {
  const source = note.title?.trim() || note.contentMd.split('\n').find((line) => line.trim()) || '';
  const plain = source.replace(/[#>*_`~[\]]/g, '').trim();
  if (!plain) return fallback;
  return plain.length > NOTE_TITLE_MAX ? `${plain.slice(0, NOTE_TITLE_MAX)}…` : plain;
};

const buildNotes = (notes: Note[], range: DateRange, fallback: string): ReportNotes => {
  const created: ReportNoteRow[] = [];
  const updated: ReportNoteRow[] = [];
  notes.forEach((note) => {
    const createdDay = dayOf(note.createdAt);
    const updatedDay = dayOf(note.updatedAt);
    if (inRange(createdDay, range)) {
      created.push({ id: note.id, title: noteTitle(note, fallback), date: createdDay });
    } else if (inRange(updatedDay, range)) {
      updated.push({ id: note.id, title: noteTitle(note, fallback), date: updatedDay });
    }
  });
  const newest = (a: ReportNoteRow, b: ReportNoteRow) => b.date.localeCompare(a.date);
  return { created: created.sort(newest), updated: updated.sort(newest) };
};

const buildTaxes = (entries: TaxEntry[], range: DateRange): ReportTaxes => {
  const taxes: ReportTaxes = { count: 0, income: 0, tax: 0, paid: 0, unpaid: 0 };
  entries.forEach((entry) => {
    if (!inRange(dayOf(entry.date), range)) return;
    taxes.count += 1;
    taxes.income += entry.incomeAmount;
    taxes.tax += entry.calculatedTax;
    if (entry.paidAt) taxes.paid += entry.calculatedTax;
    else taxes.unpaid += entry.calculatedTax;
  });
  return taxes;
};

// #endregion

// #region Public API

export const periodRange = (selection: ReportSelection, now: Date = new Date()): DateRange => {
  const year = now.getFullYear();
  const month = now.getMonth();
  switch (selection.period) {
    case ReportPeriod.ThisWeek: {
      const monday = startOfWeek(now);
      return { from: toDateString(monday), to: toDateString(addDays(monday, 6)) };
    }
    case ReportPeriod.ThisMonth:
      return { from: toDateString(new Date(year, month, 1)), to: toDateString(new Date(year, month + 1, 0)) };
    case ReportPeriod.LastMonth:
      return { from: toDateString(new Date(year, month - 1, 1)), to: toDateString(new Date(year, month, 0)) };
    case ReportPeriod.Last30Days:
      return { from: toDateString(addDays(now, -LAST_30_DAYS_OFFSET)), to: toDateString(now) };
    case ReportPeriod.ThisYear:
      return { from: `${year}-01-01`, to: `${year}-12-31` };
    default: {
      const today = toDateString(now);
      const from = selection.custom.from || today;
      const to = selection.custom.to || today;
      return from <= to ? { from, to } : { from: to, to: from };
    }
  }
};

export const buildReport = (
  selection: ReportSelection,
  sources: ReportSources,
  subject: string,
  now: Date = new Date()
): ReportData => {
  const range = periodRange(selection, now);
  const today = toDateString(now);
  const { scope, targetId } = selection;
  const report: ReportData = { range, scope, subject };

  const isAll = scope === ReportScope.All;
  const taskScopes: ReportScope[] = [ReportScope.All, ReportScope.Project, ReportScope.Goal, ReportScope.Task];
  if (taskScopes.includes(scope)) {
    const scoped = tasksInScope(sources.tasks, selection, sources.goals);
    report.tasks = buildTasks(scoped, range, today, sources.projects, sources.noProjectLabel, !isAll);
    const work = buildWork(scoped, range);
    if (!isAll || work.days.length > 0) report.work = work;
  }
  if (isAll || scope === ReportScope.Habits) {
    const habits = buildHabits(sources.tasks, range, today);
    if (!isAll || habits.length > 0) report.habits = habits;
  }
  if (sources.includeNotes && (isAll || scope === ReportScope.Notes)) {
    const notes = buildNotes(sources.notes, range, sources.untitledNoteLabel);
    if (!isAll || notes.created.length + notes.updated.length > 0) report.notes = notes;
  }
  if (sources.includeBudget && (isAll || scope === ReportScope.Budget || scope === ReportScope.Taxes)) {
    const taxes = buildTaxes(sources.taxEntries, range);
    if (scope === ReportScope.Taxes || taxes.count > 0) report.taxes = taxes;
  }
  if (sources.includeGoals && (scope === ReportScope.All || scope === ReportScope.Goal)) {
    const goals =
      scope === ReportScope.Goal ? sources.goals.filter((goal) => goal.id === targetId) : sources.goals;
    report.goals = buildGoals(goals, sources.tasks, range);
  }
  if (sources.includeBudget && (scope === ReportScope.All || scope === ReportScope.Budget)) {
    report.budget = buildBudget(sources.transactions, sources.wallets, sources.rates, range);
  }
  return report;
};

export const hasReportContent = (report: ReportData): boolean => {
  const { tasks, work, goals, budget, habits, notes, taxes } = report;
  const taskRows = tasks ? tasks.completed.length + tasks.open.length + tasks.overdue.length : 0;
  const noteRows = notes ? notes.created.length + notes.updated.length : 0;
  return (
    taskRows > 0 ||
    (tasks?.loggedMinutes ?? 0) > 0 ||
    (work?.minutes ?? 0) > 0 ||
    (habits?.length ?? 0) > 0 ||
    (goals?.length ?? 0) > 0 ||
    (budget?.count ?? 0) > 0 ||
    (taxes?.count ?? 0) > 0 ||
    noteRows > 0
  );
};

export const rangeLabel = (range: DateRange): string =>
  `${formatDateString(range.from)} — ${formatDateString(range.to)}`;

export const reportFileName = (range: DateRange): string => `${range.from}_${range.to}`;

// #endregion
