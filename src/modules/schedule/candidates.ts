import type { Task } from '@/modules/tasks/types';
import { importanceOf } from '@/modules/tasks/importance';
import { minutesFromClock } from '@/modules/tasks/utils';
import { bindableTasks } from '@/utils/taskPicker';
import type { Project } from '@/modules/projects/types';
import type { DayPattern, FixedSlot, PlanCandidate, Slot, WeekTarget } from './types';
import { taskKeyOf } from './utils';

const SESSION_MINUTES = 120;
const MAX_TIMES_PER_WEEK = 7;

const LONG_SESSION_MINUTES = 8 * 60;
const GRID_MINUTES = 15;
export const DEFAULT_SESSION_START = '09:00';

const roundToGrid = (minutes: number) => Math.max(GRID_MINUTES, Math.round(minutes / GRID_MINUTES) * GRID_MINUTES);

export const sessionStartOf = (target: WeekTarget): string => target.window?.start || DEFAULT_SESSION_START;

export const sessionMinutesOf = (target: WeekTarget): number => {
  const times = target.timesPerWeek || Math.max(1, Math.ceil(target.weeklyMinutes / LONG_SESSION_MINUTES));
  return roundToGrid(target.weeklyMinutes / times);
};

const patternOfTarget = (target: WeekTarget): DayPattern | undefined => {
  if (!target.breaks?.length || target.weeklyMinutes <= 0) return undefined;
  const span = sessionMinutesOf(target);
  const breaks = target.breaks.filter((pause) => Number.isFinite(pause.offset) && pause.minutes > 0 && pause.offset > 0 && pause.offset + pause.minutes < span);
  return { start: minutesFromClock(sessionStartOf(target)) ?? 0, span, breaks };
};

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

const timesFor = (minutes: number, pattern: DayPattern | undefined, countsBreaks: boolean) => {
  const breaks = countsBreaks ? 0 : (pattern?.breaks ?? []).reduce((sum, pause) => sum + pause.minutes, 0);
  const session = pattern ? pattern.span - breaks : SESSION_MINUTES;
  return Math.min(MAX_TIMES_PER_WEEK, Math.max(1, Math.ceil(minutes / Math.max(1, session))));
};

export const planCandidates = (
  targets: WeekTarget[],
  tasks: Task[],
  projects: Project[],
  plannedByKey: Map<string, number>,
  plannedDays: Map<string, number>,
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
    const pattern = patternOfTarget(target) ?? (last ? patternOfSlot(last) : undefined);
    return [
      {
        taskId: task.id,
        importance: importanceOf(task),
        isRest: !!target.isRest || !!task.isRest,
        remainingMinutes,
        remainingTimes: target.timesPerWeek
          ? Math.max(1, target.timesPerWeek - (plannedDays.get(target.taskKey) ?? 0))
          : timesFor(remainingMinutes, pattern, !!target.breaks?.length),
        pattern,
        allowedWindow: target.window?.start && target.window.end ? target.window : undefined,
        isFiller: target.isOptional,
        usesBuffer: target.usesBuffer,
      },
    ];
  });
};

export const fixedSlotsOf = (weekSlots: Slot[], tasks: Task[], targets: WeekTarget[]): FixedSlot[] => {
  const keyById = new Map(tasks.map((task) => [task.id, taskKeyOf(task)]));
  const restById = new Set(tasks.filter((task) => task.isRest).map((task) => task.id));
  const targetByKey = new Map(targets.map((target) => [target.taskKey, target]));
  return weekSlots.map((slot) => {
    const target = targetByKey.get(keyById.get(slot.taskId) ?? '');
    return {
      date: slot.date,
      start: slot.start,
      minutes: slot.minutes,
      isRest: !!target?.isRest || restById.has(slot.taskId),
      usesBuffer: target?.usesBuffer,
      breaks: slot.breaks,
    };
  });
};
