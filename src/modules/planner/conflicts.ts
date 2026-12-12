import type { Task } from '@/modules/tasks/types';
import { importanceOf } from '@/modules/tasks/importance';
import { minutesFromClock } from '@/modules/tasks/utils';
import { autoPlan } from './autoPlan';
import { fixedSlotsOf, slotsInWeek } from './candidates';
import type { AutoPlanInput, Slot, SlotMove } from './types';

const rangeOf = (slot: Slot) => {
  const start = minutesFromClock(slot.start) ?? 0;
  return { start, end: start + slot.minutes };
};

export const overlappingSlots = (slots: Slot[], target: Slot): Slot[] =>
  slots.filter((slot) => {
    if (slot.id === target.id || slot.date !== target.date) return false;
    const a = rangeOf(slot);
    const b = rangeOf(target);
    return a.start < b.end && b.start < a.end;
  });

export const suggestMoves = (
  displaced: Slot[],
  slots: Slot[],
  tasks: Task[],
  weekDates: string[],
  context: Pick<AutoPlanInput, 'sleep' | 'limits'>
): SlotMove[] => {
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const displacedIds = new Set(displaced.map((slot) => slot.id));
  let settled = slots.filter((slot) => !displacedIds.has(slot.id));
  return displaced.map((slot) => {
    const task = tasksById.get(slot.taskId);
    const result = autoPlan({
      weekStart: weekDates[0],
      candidates: [
        {
          taskId: slot.taskId,
          importance: task ? importanceOf(task) : 0,
          isRest: !!task?.isRest,
          remainingMinutes: slot.minutes,
          remainingTimes: 1,
          allowedWindow: task?.allowedWindow,
          usesBuffer: task?.usesBuffer,
        },
      ],
      fixedSlots: fixedSlotsOf(slotsInWeek(settled, weekDates), tasks),
      ...context,
    });
    const target = result.proposals[0];
    if (!target) return { slot, to: null };
    settled = [...settled, { ...slot, date: target.date, start: target.start }];
    return { slot, to: { date: target.date, start: target.start } };
  });
};
