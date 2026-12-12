import { clockFromMinutes, minutesFromClock } from '@/modules/tasks/utils';
import { MAX_SLOT_MINUTES, MIN_SLOT_MINUTES } from './types';
import type { Slot, SlotBreak, SlotDraft } from './types';
import type { Task } from '@/modules/tasks/types';

export const slotsByDate = (slots: Slot[]): Map<string, Slot[]> => {
  const map = new Map<string, Slot[]>();
  for (const slot of slots) map.set(slot.date, [...(map.get(slot.date) ?? []), slot]);
  return map;
};

export const slotsOnDates = (slots: Slot[], dates: string[]): Slot[] => slots.filter((slot) => dates.includes(slot.date));

export const breakMinutesOf = (slot: Pick<Slot, 'breaks'>): number =>
  (slot.breaks ?? []).reduce((sum, pause) => sum + pause.minutes, 0);

export const slotWorkMinutes = (slot: Pick<Slot, 'minutes' | 'breaks'>): number => slot.minutes - breakMinutesOf(slot);

export const slotEnd = (slot: Pick<Slot, 'start' | 'minutes'>): string =>
  clockFromMinutes((minutesFromClock(slot.start) ?? 0) + slot.minutes);

export const isValidSlotMinutes = (minutes: number): boolean =>
  Number.isFinite(minutes) && minutes >= MIN_SLOT_MINUTES && minutes <= MAX_SLOT_MINUTES;

export const isValidSlot = (slot: Pick<SlotDraft, 'start' | 'minutes'>): boolean => {
  const start = minutesFromClock(slot.start);
  return start !== null && isValidSlotMinutes(slot.minutes) && start + slot.minutes <= MAX_SLOT_MINUTES;
};

export const validBreaks = (start: string, minutes: number, breaks: SlotBreak[] = []): SlotBreak[] | undefined => {
  const from = minutesFromClock(start) ?? 0;
  const kept = breaks.filter((pause) => {
    const pauseStart = minutesFromClock(pause.start);
    return pauseStart !== null && pause.minutes > 0 && pauseStart >= from && pauseStart + pause.minutes <= from + minutes;
  });
  return kept.length ? kept : undefined;
};

export const lastSlotOfTask = (taskId: string, slots: Slot[]): Slot | undefined =>
  slots
    .filter((slot) => slot.taskId === taskId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start))[0];

export const shiftedBreaks = (template: Slot, start: string): SlotBreak[] | undefined => {
  const delta = (minutesFromClock(start) ?? 0) - (minutesFromClock(template.start) ?? 0);
  return template.breaks?.map((pause) => ({
    ...pause,
    start: clockFromMinutes((minutesFromClock(pause.start) ?? 0) + delta),
  }));
};

export const taskKeyOf = (task: Pick<Task, 'id' | 'seriesId'>): string => task.seriesId ?? task.id;

export const plannedMinutesByKey = (
  slots: Slot[],
  tasks: Task[],
  breaksCountedKeys: ReadonlySet<string> = new Set()
): Map<string, number> => {
  const keyById = new Map(tasks.map((task) => [task.id, taskKeyOf(task)]));
  const totals = new Map<string, number>();
  for (const slot of slots) {
    const key = keyById.get(slot.taskId);
    if (!key) continue;
    const minutes = breaksCountedKeys.has(key) ? slot.minutes : slotWorkMinutes(slot);
    totals.set(key, (totals.get(key) ?? 0) + minutes);
  }
  return totals;
};

export const plannedDaysByKey = (slots: Slot[], tasks: Task[]): Map<string, number> => {
  const keyById = new Map(tasks.map((task) => [task.id, taskKeyOf(task)]));
  const days = new Map<string, Set<string>>();
  for (const slot of slots) {
    const key = keyById.get(slot.taskId);
    if (key) days.set(key, (days.get(key) ?? new Set()).add(slot.date));
  }
  return new Map([...days].map(([key, dates]) => [key, dates.size]));
};

export const staleTargetKeys = (targetKeys: string[], tasks: Task[]): Map<string, string> => {
  const seriesById = new Map(tasks.filter((task) => task.seriesId).map((task) => [task.id, task.seriesId as string]));
  return new Map(targetKeys.flatMap((key) => (seriesById.has(key) ? [[key, seriesById.get(key) as string] as const] : [])));
};
