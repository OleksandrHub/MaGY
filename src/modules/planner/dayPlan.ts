import type { PlannedBlock, Task } from '@/modules/tasks/types';
import { clockFromMinutes, minutesFromClock, timeBlockEnd } from '@/modules/tasks/utils';
import { scheduledKeysOn, slotsOn, taskKeyOf } from './slotQueries';
import type { Slot } from './types';

export interface DayPlan {
  rows: PlannedBlock[];
  unassignedMinutes: number;
}

const slotRows = (slot: Slot, task: Task | undefined, fallbackTitle: string): PlannedBlock[] => {
  const start = minutesFromClock(slot.start) ?? 0;
  const title = task?.title ?? fallbackTitle;
  const isRest = !!task?.isRest;
  const pieces: PlannedBlock[] = [];
  let cursor = start;
  for (const pause of [...(slot.breaks ?? [])].sort((a, b) => a.start.localeCompare(b.start))) {
    const pauseStart = minutesFromClock(pause.start) ?? cursor;
    if (pauseStart > cursor) pieces.push(piece(slot, title, cursor, pauseStart - cursor, isRest, false, pieces.length));
    pieces.push(piece(slot, title, pauseStart, pause.minutes, true, true, pieces.length));
    cursor = pauseStart + pause.minutes;
  }
  const end = start + slot.minutes;
  if (end > cursor) pieces.push(piece(slot, title, cursor, end - cursor, isRest, false, pieces.length));
  return pieces;
};

const piece = (
  slot: Slot,
  title: string,
  start: number,
  minutes: number,
  isRest: boolean,
  isBreak: boolean,
  index: number
): PlannedBlock => ({
  taskId: slot.taskId,
  title,
  blockId: `${slot.id}:${index}`,
  start: clockFromMinutes(start),
  end: clockFromMinutes(start + minutes),
  minutes,
  isRest,
  isBreak,
});

export const dayPlan = (tasks: Task[], slots: Slot[], date: string, fallbackTitle: string): DayPlan => {
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const scheduled = scheduledKeysOn(slots, tasks, date);
  const rows: PlannedBlock[] = slotsOn(slots, date).flatMap((slot) => slotRows(slot, tasksById.get(slot.taskId), fallbackTitle));
  let unassignedMinutes = 0;

  for (const task of tasks) {
    if (task.dueDate !== date || task.isArchived || task.skipped || scheduled.has(taskKeyOf(task))) continue;
    const blocks = (task.timeBlocks ?? []).filter((block) => block.start && block.minutes > 0);
    if (blocks.length === 0) {
      if (!task.isRest) unassignedMinutes += task.estimatedMinutes ?? 0;
      continue;
    }
    for (const block of blocks) {
      rows.push({
        taskId: task.id,
        title: task.title,
        blockId: block.id,
        start: block.start,
        end: timeBlockEnd(block),
        minutes: block.minutes,
        isRest: !!task.isRest || !!block.isBreak,
        isBreak: !!block.isBreak,
      });
    }
  }

  rows.sort((a, b) => (minutesFromClock(a.start) ?? 0) - (minutesFromClock(b.start) ?? 0));
  return { rows, unassignedMinutes };
};
