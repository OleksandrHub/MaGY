import type { PendingBlockCheck, Task } from '@/modules/tasks/types';
import { minutesFromClock } from '@/modules/tasks/utils';
import { slotWorkMinutes, slotsOn, taskKeyOf } from './slotQueries';
import type { Slot } from './types';

export const pendingSlotChecks = (
  tasks: Task[],
  slots: Slot[],
  nowMinutes: number,
  forcedTaskKeys: ReadonlySet<string>,
  today: string
): PendingBlockCheck[] => {
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  return slotsOn(slots, today).flatMap((slot) => {
    const task = tasksById.get(slot.taskId);
    if (!task || slot.fact || task.isRest) return [];
    const hasEnded = (minutesFromClock(slot.start) ?? 0) + slot.minutes <= nowMinutes;
    if (!hasEnded && !forcedTaskKeys.has(taskKeyOf(task))) return [];
    return [
      {
        task,
        block: { id: slot.id, start: slot.start, minutes: slot.minutes },
        slotId: slot.id,
        plannedWorkMinutes: slotWorkMinutes(slot),
      },
    ];
  });
};
