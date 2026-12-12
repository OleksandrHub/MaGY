import type { Task, TimeBlock } from '@/modules/tasks/types';
import { clockFromMinutes, minutesFromClock } from '@/modules/tasks/utils';
import type { Slot } from './types';

export interface ScheduleAssignment {
  taskId: string;
  dueDate: string;
  timeBlocks: TimeBlock[];
}

export interface TransferPlan {
  assignments: ScheduleAssignment[];
  skipped: Slot[];
}

export const workBlocksOf = (slot: Slot): TimeBlock[] => {
  const start = minutesFromClock(slot.start) ?? 0;
  const end = start + slot.minutes;
  const pauses = (slot.breaks ?? [])
    .map((pause) => ({ start: minutesFromClock(pause.start) ?? start, end: (minutesFromClock(pause.start) ?? start) + pause.minutes }))
    .sort((a, b) => a.start - b.start);
  const blocks: TimeBlock[] = [];
  let cursor = start;
  for (const pause of [...pauses, { start: end, end }]) {
    if (pause.start > cursor) blocks.push({ id: crypto.randomUUID(), start: clockFromMinutes(cursor), minutes: pause.start - cursor });
    cursor = Math.max(cursor, pause.end);
  }
  return blocks;
};

const byTime = (a: Slot, b: Slot) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start);

export const planTransfer = (slots: Slot[], tasks: Task[]): TransferPlan => {
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const assignments = new Map<string, ScheduleAssignment>();
  const skipped: Slot[] = [];

  for (const slot of [...slots].sort(byTime)) {
    const task = tasksById.get(slot.taskId);
    if (!task) {
      skipped.push(slot);
      continue;
    }
    const target = task.seriesId
      ? tasks.find((item) => item.seriesId === task.seriesId && item.dueDate === slot.date && !item.isCompleted && !item.skipped)
      : task;
    const existing = target ? assignments.get(target.id) : undefined;
    if (!target || target.isCompleted || (existing && existing.dueDate !== slot.date)) {
      skipped.push(slot);
      continue;
    }
    assignments.set(target.id, {
      taskId: target.id,
      dueDate: slot.date,
      timeBlocks: [...(existing?.timeBlocks ?? []), ...workBlocksOf(slot)],
    });
  }

  return { assignments: [...assignments.values()], skipped };
};
