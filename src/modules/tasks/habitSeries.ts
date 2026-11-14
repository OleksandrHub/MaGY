import type { Task } from './types';
import { computeNextDueDate } from './habitRule';
import { addDays, parseDateString, toDateString } from './dateUtils';

// Hard ceiling on dates one manual extension may create per series. The user
// picks the end date, so nothing else bounds this: a daily habit extended to
// «in five years» would otherwise materialize ~1800 rows on a phone.
// See docs/dev/habit-manual-extension.md.
const MAX_EXTEND_OCCURRENCES = 180;

// Generates the habit's occurrences from `fromDate` through `untilDate`
// (YYYY-MM-DD), stopping at `MAX_EXTEND_OCCURRENCES` as a guard.
//
// Every date becomes an independent task (own id + own subtasks) sharing the
// base `seriesId` — so the calendar shows the whole recurrence ahead and each
// date can carry different subtasks. The first date is after `fromDate`.
//
// The loop stops at `untilDate` rather than building the ceiling and letting
// the caller filter: each occurrence allocates a uuid per task plus one per
// subtask, and discarding that work froze the phone —
// see docs/dev/habit-manual-extension.md.
const generateOccurrences = (
  base: Task,
  fromDate: Date,
  startCompletionCount: number,
  untilDate: string
): Task[] => {
  if (!base.habitRule) return [];
  const occurrences: Task[] = [];
  let cursor = fromDate;
  let completionCount = startCompletionCount;
  for (let i = 0; i < MAX_EXTEND_OCCURRENCES; i += 1) {
    const next = computeNextDueDate(base.habitRule, cursor, completionCount);
    if (!next) break;
    if (toDateString(next) > untilDate) break;
    completionCount += 1;
    cursor = next;
    occurrences.push({
      ...base,
      id: crypto.randomUUID(),
      dueDate: toDateString(next),
      isCompleted: false,
      completedAt: undefined,
      completionCount,
      postponeCount: 0,
      createdAt: new Date().toISOString(),
      // A future date has no time spent yet. The base may be a completed
      // occurrence carrying timeLog/actualMinutes — do NOT copy those, or the
      // logged time would be multiplied across every materialized date.
      actualMinutes: undefined,
      timeLog: undefined,
      // Fresh subtask copies per date — each occurrence is independently editable.
      subtasks: base.subtasks.map((st) => ({ ...st, id: crypto.randomUUID(), isCompleted: false })),
    });
  }
  return occurrences;
};

// Extends one series up to (and including) `endDate`, the date the user picked.
//
// Manual only — the user presses «Extend habits» and chooses how far.
// Nothing here runs on completion, on skip or on startup: automatic top-up
// was removed on purpose, see docs/dev/habit-manual-extension.md.
export const extendSeriesTo = (seriesId: string, endDate: string, allTasks: Task[]): Task[] => {
  const base = allTasks.find((t) => t.seriesId === seriesId && t.habitRule);
  if (!base?.habitRule) return [];
  const seriesTasks = allTasks.filter((t) => t.seriesId === seriesId);
  const existingDates = new Set(seriesTasks.map((t) => t.dueDate));
  const latest = seriesTasks
    .filter((t) => t.dueDate)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
    .at(-1);
  // Already materialized through the chosen date — nothing to add.
  if (latest?.dueDate && latest.dueDate >= endDate) return [];
  // Resume after the last materialized date, but never walk up from the past:
  // a series left alone for a month would spend the loop budget on dates that
  // are already behind us and reach the end date with nothing to show.
  const yesterday = toDateString(addDays(new Date(), -1));
  const resumeFrom =
    latest?.dueDate && latest.dueDate > yesterday ? latest.dueDate : yesterday;
  const startCount = latest?.completionCount ?? base.completionCount ?? 0;
  return generateOccurrences(base, parseDateString(resumeFrom), startCount, endDate).filter(
    (t) => t.dueDate !== undefined && !existingDates.has(t.dueDate)
  );
};

// #region Series state

// A habit is stopped by archiving: a series with ANY archived row is stopped
// and is never extended, even if some of its rows were restored one by one.
export const isSeriesStopped = (tasks: Task[], seriesId: string): boolean =>
  tasks.some((task) => task.seriesId === seriesId && task.isArchived);

// Series the global «Extend habits» button may extend.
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

// Legacy habits have no seriesId: give each its own series. No dates are
// materialized — extending is manual (docs/dev/habit-manual-extension.md).
export const backfillSeriesIds = (tasks: Task[]): Task[] =>
  tasks.map((task) =>
    task.type === 'HABIT' && task.habitRule && !task.seriesId
      ? { ...task, seriesId: crypto.randomUUID() }
      : task
  );

// Archiving a habit stops the whole series. Older data may hold series where
// only some dates were archived — finish the job so those habits stay stopped
// and their leftover dates leave the active list.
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

// The completed copy of a habit occurrence, with its streak worked out from the
// series' history: the streak continues when the last completed date was yesterday.
export const completeHabitOccurrence = (target: Task, allTasks: Task[], today: string): Task => {
  const yesterday = toDateString(addDays(parseDateString(today), -1));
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
    streak: lastCompleted?.completedAt === yesterday ? (lastCompleted.streak ?? 0) + 1 : 1,
    lastCompletedDate: today,
  };
};

// #endregion
