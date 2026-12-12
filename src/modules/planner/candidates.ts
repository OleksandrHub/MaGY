import type { Task } from '@/modules/tasks/types';
import { importanceOf } from '@/modules/tasks/importance';
import type { DayPattern, FixedSlot, PlanCandidate, Slot } from './types';
import { minutesFromClock } from '@/modules/tasks/utils';
import { lastSlotOf, patternOfSlot } from './slotShape';

const taskKey = (task: Task) => task.seriesId ?? task.id;

export const slotsInWeek = (slots: Slot[], dates: string[]) => slots.filter((slot) => dates.includes(slot.date));

export const dayPatternOf = (task: Task): DayPattern | undefined => {
  const blocks = (task.timeBlocks ?? [])
    .map((block) => ({ start: minutesFromClock(block.start), minutes: block.minutes, isBreak: !!block.isBreak }))
    .filter((block): block is { start: number; minutes: number; isBreak: boolean } => block.start !== null && block.minutes > 0)
    .sort((a, b) => a.start - b.start);
  if (blocks.length === 0) return undefined;
  const start = blocks[0].start;
  const end = Math.max(...blocks.map((block) => block.start + block.minutes));
  const breaks: DayPattern['breaks'] = [];
  let cursor = start;
  for (const block of blocks) {
    if (block.start > cursor) breaks.push({ offset: cursor - start, minutes: block.start - cursor });
    if (block.isBreak) breaks.push({ offset: block.start - start, minutes: block.minutes });
    cursor = Math.max(cursor, block.start + block.minutes);
  }
  return { start, span: end - start, breaks };
};

const patternWorkMinutes = (pattern: DayPattern) =>
  pattern.span - pattern.breaks.reduce((sum, pause) => sum + pause.minutes, 0);

const weeklyMinutesOf = (task: Task, pattern?: DayPattern): number => {
  if (task.weeklyMinutes) return task.weeklyMinutes;
  return pattern ? patternWorkMinutes(pattern) * (task.timesPerWeek ?? 1) : 0;
};

const isPlannable = (task: Task, pattern?: DayPattern) =>
  (task.weeklyMinutes ?? 0) > 0 || ((task.timesPerWeek ?? 0) > 0 && !!pattern);

export const learnedPatternOf = (task: Task, tasks: Task[], history: Slot[]): DayPattern | undefined => {
  const last = lastSlotOf(task, tasks, history);
  return (last && patternOfSlot(last)) ?? dayPatternOf(task);
};

const AUTO_SESSION_MINUTES = 120;
const MAX_TIMES_PER_WEEK = 7;

export const autoTimesPerWeek = (weeklyMinutes: number): number =>
  Math.min(MAX_TIMES_PER_WEEK, Math.max(1, Math.ceil(weeklyMinutes / AUTO_SESSION_MINUTES)));

const isOpen = (task: Task) => !task.isArchived && (!!task.seriesId || !task.isCompleted);

const PLANNING_FIELDS = ['importance', 'weeklyMinutes', 'timesPerWeek', 'allowedWindow', 'usesBuffer', 'isRest', 'timeBlocks'] as const;

const hasValue = (value: unknown) => value !== undefined && !(Array.isArray(value) && value.length === 0);

export const representativeOf = (occurrences: Task[]): Task => {
  const ordered = [...occurrences].sort(
    (a, b) => Number(!b.isCompleted) - Number(!a.isCompleted) || (b.dueDate ?? '').localeCompare(a.dueDate ?? '')
  );
  const merged = Object.fromEntries(
    PLANNING_FIELDS.map((field) => [field, ordered.find((task) => hasValue(task[field]))?.[field]])
  );
  return { ...ordered[0], ...merged };
};

const timesPerWeekOf = (task: Task, weeklyMinutes: number, pattern?: DayPattern): number => {
  if (!pattern || !task.weeklyMinutes) return task.timesPerWeek || autoTimesPerWeek(weeklyMinutes);
  const timesByHours = Math.max(1, Math.ceil(task.weeklyMinutes / patternWorkMinutes(pattern)));
  return task.timesPerWeek ? Math.min(task.timesPerWeek, timesByHours) : timesByHours;
};

export const planCandidates = (tasks: Task[], weekSlots: Slot[], history: Slot[] = []): PlanCandidate[] => {
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const plannedByKey = new Map<string, { minutes: number; times: number }>();
  for (const slot of weekSlots) {
    const task = tasksById.get(slot.taskId);
    if (!task) continue;
    const entry = plannedByKey.get(taskKey(task)) ?? { minutes: 0, times: 0 };
    plannedByKey.set(taskKey(task), { minutes: entry.minutes + slot.minutes, times: entry.times + 1 });
  }

  const groups = new Map<string, Task[]>();
  for (const task of tasks.filter(isOpen)) groups.set(taskKey(task), [...(groups.get(taskKey(task)) ?? []), task]);

  return [...groups.values()]
    .map(representativeOf)
    .map((task) => ({ task, pattern: learnedPatternOf(task, tasks, history) }))
    .filter(({ task, pattern }) => isPlannable(task, pattern))
    .map(({ task, pattern }) => {
      const planned = plannedByKey.get(taskKey(task)) ?? { minutes: 0, times: 0 };
      const weeklyMinutes = weeklyMinutesOf(task, pattern);
      const timesPerWeek = timesPerWeekOf(task, weeklyMinutes, pattern);
      return {
        taskId: task.id,
        importance: importanceOf(task),
        isRest: !!task.isRest,
        remainingMinutes: Math.max(0, weeklyMinutes - planned.minutes),
        remainingTimes: Math.max(1, timesPerWeek - planned.times),
        allowedWindow: task.allowedWindow,
        pattern,
        usesBuffer: task.usesBuffer,
        isFiller: task.isFiller,
      };
    })
    .filter((candidate) => candidate.remainingMinutes > 0);
};

export const fixedSlotsOf = (weekSlots: Slot[], tasks: Task[]): FixedSlot[] => {
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  return weekSlots.map((slot) => ({
    date: slot.date,
    start: slot.start,
    minutes: slot.minutes,
    isRest: !!tasksById.get(slot.taskId)?.isRest,
    breaks: slot.breaks,
    usesBuffer: !!tasksById.get(slot.taskId)?.usesBuffer,
  }));
};
