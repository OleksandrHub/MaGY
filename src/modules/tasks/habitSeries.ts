import type { Task } from './types';
import { computeNextDueDate } from './habitRule';
import { addDays, parseDateString, toDateString, todayDateString } from './dateUtils';

const MAX_EXTEND_OCCURRENCES = 180;

// #region Extension

const byDueDate = (a: Task, b: Task): number => (a.dueDate ?? '').localeCompare(b.dueDate ?? '');

const isOpen = (task: Task): boolean => !task.isCompleted && !task.skipped;

export const pickTemplate = (rows: Task[]): Task | undefined => {
  const withRule = rows.filter((task) => task.habitRule).sort(byDueDate);
  return withRule.filter(isOpen).at(-1) ?? withRule.at(-1);
};

export const buildOccurrence = (template: Task, dueDate: string, completionCount: number): Task => ({
  ...template,
  id: crypto.randomUUID(),
  dueDate,
  isCompleted: false,
  completedAt: undefined,
  skipped: undefined,
  skippedAt: undefined,
  streak: undefined,
  lastCompletedDate: undefined,
  completionCount,
  postponeCount: 0,
  createdAt: new Date().toISOString(),
  actualMinutes: undefined,
  timeLog: undefined,
  subtasks: template.subtasks.map((st) => ({ ...st, id: crypto.randomUUID(), isCompleted: false })),
});

export const extendSeriesTo = (seriesId: string, endDate: string, allTasks: Task[]): Task[] => {
  const rows = allTasks.filter((task) => task.seriesId === seriesId);
  const template = pickTemplate(rows);
  if (!template?.habitRule) return [];

  const rule = template.habitRule;
  const dated = rows.filter((task) => task.dueDate).sort(byDueDate);
  const rowByDate = new Map(dated.map((task) => [task.dueDate as string, task]));
  const today = todayDateString();
  const anchor = dated.filter((task) => (task.dueDate as string) <= today).at(-1) ?? dated[0];

  let cursor = anchor?.dueDate ? parseDateString(anchor.dueDate) : addDays(new Date(), -1);
  let completionCount = anchor?.completionCount ?? template.completionCount ?? 0;
  const created: Task[] = [];
  const maxSteps = MAX_EXTEND_OCCURRENCES + dated.length;

  for (let step = 0; step < maxSteps && created.length < MAX_EXTEND_OCCURRENCES; step += 1) {
    const next = computeNextDueDate(rule, cursor, completionCount);
    if (!next) break;
    const dueDate = toDateString(next);
    if (dueDate > endDate) break;
    cursor = next;

    const existing = rowByDate.get(dueDate);
    if (existing) {
      completionCount = existing.completionCount ?? completionCount + 1;
      continue;
    }
    completionCount += 1;
    if (dueDate >= today) created.push(buildOccurrence(template, dueDate, completionCount));
  }
  return created;
};

// #endregion

// #region Series state

export const isSeriesStopped = (tasks: Task[], seriesId: string): boolean =>
  tasks.some((task) => task.seriesId === seriesId && task.isArchived);

export const extendableSeriesIds = (tasks: Task[]): string[] => {
  const stopped = new Set(
    tasks.filter((task) => task.isArchived && task.seriesId).map((task) => task.seriesId)
  );
  const ids = new Set<string>();
  for (const task of tasks) {
    if (task.type === 'HABIT' && task.seriesId && !stopped.has(task.seriesId)) ids.add(task.seriesId);
  }
  return [...ids];
};

export const backfillSeriesIds = (tasks: Task[]): Task[] =>
  tasks.map((task) =>
    task.type === 'HABIT' && task.habitRule && !task.seriesId
      ? { ...task, seriesId: crypto.randomUUID() }
      : task
  );

export const archiveStoppedSeries = (tasks: Task[]): Task[] => {
  const archivedAtBySeries = new Map<string, string | undefined>();
  for (const task of tasks) {
    if (task.type === 'HABIT' && task.seriesId && task.isArchived && !archivedAtBySeries.has(task.seriesId)) {
      archivedAtBySeries.set(task.seriesId, task.archivedAt);
    }
  }
  if (archivedAtBySeries.size === 0) return tasks;
  return tasks.map((task) => {
    if (task.type !== 'HABIT' || !task.seriesId || task.isArchived) return task;
    if (!archivedAtBySeries.has(task.seriesId)) return task;
    return {
      ...task,
      isArchived: true,
      archivedAt: archivedAtBySeries.get(task.seriesId) ?? new Date().toISOString(),
    };
  });
};

// #endregion

// #region Completing an occurrence

export const completeHabitOccurrence = (target: Task, allTasks: Task[], today: string): Task => {
  const seriesId = target.seriesId ?? crypto.randomUUID();
  const lastCompleted = allTasks
    .filter((task) => task.seriesId === seriesId && task.isCompleted && task.completedAt)
    .sort((a, b) => (a.completedAt ?? '').localeCompare(b.completedAt ?? ''))
    .at(-1);
  return {
    ...target,
    seriesId,
    isCompleted: true,
    completedAt: today,
    completionCount: (lastCompleted?.completionCount ?? 0) + 1,
    lastCompletedDate: today,
  };
};

// #endregion

// #region Streaks

export const recomputeStreaks = (tasks: Task[], today: string): Task[] => {
  const rowsBySeries = new Map<string, Task[]>();
  tasks.forEach((task) => {
    if (task.type !== 'HABIT' || !task.seriesId) return;
    rowsBySeries.set(task.seriesId, [...(rowsBySeries.get(task.seriesId) ?? []), task]);
  });

  const streakById = new Map<string, number | undefined>();
  rowsBySeries.forEach((rows) => {
    let running = 0;
    [...rows].sort(byDueDate).forEach((task) => {
      if (task.isCompleted) running += 1;
      else if (!task.skipped && task.dueDate && task.dueDate < today) running = 0;
      streakById.set(task.id, running > 0 ? running : undefined);
    });
  });

  return tasks.map((task) => {
    if (!streakById.has(task.id)) return task;
    const streak = streakById.get(task.id);
    return task.streak === streak ? task : { ...task, streak };
  });
};

// #endregion
