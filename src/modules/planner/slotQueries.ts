import type { Task } from '@/modules/tasks/types';
import { clockFromMinutes, minutesFromClock } from '@/modules/tasks/utils';
import type { Slot } from './types';

export const taskKeyOf = (task: Pick<Task, 'id' | 'seriesId'>): string => task.seriesId ?? task.id;

export const slotsOn = (slots: Slot[], date: string): Slot[] => slots.filter((slot) => slot.date === date);

export const scheduledKeysOn = (slots: Slot[], tasks: Task[], date: string): Set<string> => {
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  return new Set(
    slotsOn(slots, date).flatMap((slot) => {
      const task = tasksById.get(slot.taskId);
      return task ? [taskKeyOf(task)] : [];
    })
  );
};

export const breakMinutesOf = (slot: Slot): number => (slot.breaks ?? []).reduce((sum, pause) => sum + pause.minutes, 0);

export const slotWorkMinutes = (slot: Slot): number => slot.minutes - breakMinutesOf(slot);

export const slotEnd = (slot: Slot): string => clockFromMinutes((minutesFromClock(slot.start) ?? 0) + slot.minutes);
