import type { Task } from '@/modules/tasks/types';
import { clockFromMinutes, minutesFromClock } from '@/modules/tasks/utils';
import { taskKeyOf } from './slotQueries';
import type { DayPattern, Slot, SlotBreak } from './types';

export interface SlotShape {
  start: string;
  minutes: number;
  breaks?: SlotBreak[];
}

const byRecency = (a: Slot, b: Slot) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start);

export const lastSlotOf = (task: Task, tasks: Task[], slots: Slot[], beforeDate?: string): Slot | undefined => {
  const key = taskKeyOf(task);
  const keyById = new Map(tasks.map((item) => [item.id, taskKeyOf(item)]));
  return slots
    .filter((slot) => keyById.get(slot.taskId) === key && (!beforeDate || slot.date < beforeDate))
    .sort(byRecency)[0];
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

export const shapeOfPattern = (pattern: DayPattern): SlotShape => ({
  start: clockFromMinutes(pattern.start),
  minutes: pattern.span,
  breaks: pattern.breaks.length
    ? pattern.breaks.map((pause) => ({ start: clockFromMinutes(pattern.start + pause.offset), minutes: pause.minutes }))
    : undefined,
});

export const shiftShape = (shape: SlotShape, start: string): SlotShape => {
  const delta = (minutesFromClock(start) ?? 0) - (minutesFromClock(shape.start) ?? 0);
  return {
    start,
    minutes: shape.minutes,
    breaks: shape.breaks?.map((pause) => ({
      ...pause,
      start: clockFromMinutes((minutesFromClock(pause.start) ?? 0) + delta),
    })),
  };
};

export const validBreaks = (start: string, minutes: number, breaks: SlotBreak[] = []): SlotBreak[] | undefined => {
  const from = minutesFromClock(start) ?? 0;
  const kept = breaks.filter((pause) => {
    const pauseStart = minutesFromClock(pause.start);
    return pauseStart !== null && pause.minutes > 0 && pauseStart >= from && pauseStart + pause.minutes <= from + minutes;
  });
  return kept.length ? kept : undefined;
};
