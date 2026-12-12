import type { Task } from '@/modules/tasks/types';
import { BlockFactStatus } from '@/modules/tasks/types';
import { addDays, startOfWeek, toDateString } from '@/modules/tasks/dateUtils';
import type { Slot } from './types';
import { autoTimesPerWeek } from './candidates';
import { clockFromMinutes, minutesFromClock } from '@/modules/tasks/utils';

const DAYS_PER_WEEK = 7;

export interface WeekProgress {
  doneTimes: number;
  targetTimes: number;
  doneMinutes: number;
  targetMinutes: number;
}

const isDone = (slot: Slot) =>
  slot.fact?.status === BlockFactStatus.AsPlanned || slot.fact?.status === BlockFactStatus.Changed;

export const currentWeekDates = (today: Date = new Date()): string[] => {
  const monday = startOfWeek(today);
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => toDateString(addDays(monday, index)));
};

export const weekProgressOf = (task: Task, slots: Slot[], weekDates: string[]): WeekProgress => {
  const mine = slots.filter((slot) => slot.taskId === task.id && weekDates.includes(slot.date));
  const done = mine.filter(isDone);
  return {
    doneTimes: done.length,
    targetTimes: task.timesPerWeek || (task.weeklyMinutes ? autoTimesPerWeek(task.weeklyMinutes) : mine.length),
    doneMinutes: done.reduce((sum, slot) => sum + (slot.fact?.minutes ?? 0), 0),
    targetMinutes: task.weeklyMinutes ?? 0,
  };
};

const DEFAULT_SESSION_MINUTES = 60;
const SESSION_STEP = 5;

export const sessionMinutesOf = (task: Task): number => {
  const weekly = task.weeklyMinutes ?? 0;
  if (!weekly) return DEFAULT_SESSION_MINUTES;
  const times = task.timesPerWeek || autoTimesPerWeek(weekly);
  return Math.max(SESSION_STEP, Math.round(weekly / times / SESSION_STEP) * SESSION_STEP);
};

export const nowClock = (now: Date = new Date()): string => clockFromMinutes(now.getHours() * 60 + now.getMinutes());

export const sessionEndingAt = (end: string, minutes: number): string =>
  clockFromMinutes(Math.max(0, (minutesFromClock(end) ?? 0) - minutes));
