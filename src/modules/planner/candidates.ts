import type { Task } from '@/modules/tasks/types';
import { importanceOf } from '@/modules/tasks/importance';
import type { DayPattern, FixedSlot, PlanCandidate, Slot } from './types';
import { minutesFromClock } from '@/modules/tasks/utils';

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

const weeklyMinutesOf = (task: Task): number => {
  if (task.weeklyMinutes) return task.weeklyMinutes;
  const pattern = dayPatternOf(task);
  return pattern ? patternWorkMinutes(pattern) * (task.timesPerWeek ?? 1) : 0;
};

const isPlannable = (task: Task) => (task.weeklyMinutes ?? 0) > 0 || ((task.timesPerWeek ?? 0) > 0 && !!dayPatternOf(task));

export const planCandidates = (tasks: Task[], weekSlots: Slot[]): PlanCandidate[] => {
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const plannedByKey = new Map<string, { minutes: number; times: number }>();
  for (const slot of weekSlots) {
    const task = tasksById.get(slot.taskId);
    if (!task) continue;
    const entry = plannedByKey.get(taskKey(task)) ?? { minutes: 0, times: 0 };
    plannedByKey.set(taskKey(task), { minutes: entry.minutes + slot.minutes, times: entry.times + 1 });
  }

  const seen = new Set<string>();
  return tasks
    .filter((task) => !task.isArchived && !task.isCompleted && isPlannable(task))
    .filter((task) => {
      if (seen.has(taskKey(task))) return false;
      seen.add(taskKey(task));
      return true;
    })
    .map((task) => {
      const planned = plannedByKey.get(taskKey(task)) ?? { minutes: 0, times: 0 };
      return {
        taskId: task.id,
        importance: importanceOf(task),
        isRest: !!task.isRest,
        remainingMinutes: Math.max(0, weeklyMinutesOf(task) - planned.minutes),
        remainingTimes: Math.max(1, (task.timesPerWeek ?? 1) - planned.times),
        allowedWindow: task.allowedWindow,
        pattern: dayPatternOf(task),
        usesBuffer: task.usesBuffer,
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
