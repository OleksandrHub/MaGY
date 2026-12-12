import type { Task } from '@/modules/tasks/types';
import { importanceOf } from '@/modules/tasks/importance';
import { minutesFromClock } from '@/modules/tasks/utils';
import { bindableTasks } from '@/utils/taskPicker';
import type { Project } from '@/modules/projects/types';
import type { DayPattern, FixedSlot, PlanCandidate, Slot, WeekTarget } from './types';
import { taskKeyOf } from './utils';

const SESSION_MINUTES = 120;
const MAX_TIMES_PER_WEEK = 7;

export const patternOfSlot = (slot: Slot): DayPattern | undefined => {
  const start = minutesFromClock(slot.start);
  if (start === null || slot.minutes <= 0) return undefined;
  const breaks = (slot.breaks ?? []).flatMap((pause) => {
    const pauseStart = minutesFromClock(pause.start);
    return pauseStart === null ? [] : [{ offset: pauseStart - start, minutes: pause.minutes }];
  });
  return { start, span: slot.minutes, breaks };
};

const lastSlotOfKey = (key: string, keyById: Map<string, string>, history: Slot[]) =>
  history
    .filter((slot) => keyById.get(slot.taskId) === key)
    .sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start))[0];

const timesFor = (minutes: number, pattern?: DayPattern) => {
  const session = pattern ? pattern.span - pattern.breaks.reduce((sum, pause) => sum + pause.minutes, 0) : SESSION_MINUTES;
  return Math.min(MAX_TIMES_PER_WEEK, Math.max(1, Math.ceil(minutes / Math.max(1, session))));
};

export const planCandidates = (
  targets: WeekTarget[],
  tasks: Task[],
  projects: Project[],
  plannedByKey: Map<string, number>,
  history: Slot[]
): PlanCandidate[] => {
  const keyById = new Map(tasks.map((task) => [task.id, taskKeyOf(task)]));
  const representativeByKey = new Map(
    bindableTasks(tasks.filter((task) => !task.isArchived), projects).map((item) => [taskKeyOf(item.task), item.task])
  );

  return targets.flatMap((target) => {
    const task = representativeByKey.get(target.taskKey);
    const remainingMinutes = target.weeklyMinutes - (plannedByKey.get(target.taskKey) ?? 0);
    if (!task || remainingMinutes <= 0) return [];
    const last = lastSlotOfKey(target.taskKey, keyById, history);
    const pattern = last ? patternOfSlot(last) : undefined;
    return [
      {
        taskId: task.id,
        importance: importanceOf(task),
        isRest: false,
        remainingMinutes,
        remainingTimes: timesFor(remainingMinutes, pattern),
        pattern,
      },
    ];
  });
};

export const fixedSlotsOf = (weekSlots: Slot[]): FixedSlot[] =>
  weekSlots.map((slot) => ({ date: slot.date, start: slot.start, minutes: slot.minutes, isRest: false, breaks: slot.breaks }));
