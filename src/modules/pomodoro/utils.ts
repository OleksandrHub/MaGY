import type { Task } from '@/types';
import { todayDateString } from '@/modules/tasks/dateUtils';
import { PomodoroMode, SECONDS_PER_MINUTE } from './types';
import type { PomodoroSettings } from './types';

// #region Public API

export const modeMinutes = (settings: PomodoroSettings, mode: PomodoroMode): number => {
  if (mode === PomodoroMode.Focus) return settings.focusMinutes;
  if (mode === PomodoroMode.ShortBreak) return settings.shortBreakMinutes;
  return settings.longBreakMinutes;
};

export const modeSeconds = (settings: PomodoroSettings, mode: PomodoroMode): number =>
  modeMinutes(settings, mode) * SECONDS_PER_MINUTE;

export const nextModeAfterFocus = (
  cycleCount: number,
  sessionsBeforeLongBreak: number
): PomodoroMode =>
  sessionsBeforeLongBreak > 0 && cycleCount % sessionsBeforeLongBreak === 0
    ? PomodoroMode.LongBreak
    : PomodoroMode.ShortBreak;

export const formatClock = (totalSeconds: number): string => {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / SECONDS_PER_MINUTE);
  const seconds = safe % SECONDS_PER_MINUTE;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

export const ringProgress = (secondsLeft: number, durationSeconds: number): number => {
  if (durationSeconds <= 0) return 0;
  const done = 1 - secondsLeft / durationSeconds;
  return Math.min(1, Math.max(0, done));
};

export const loggedMinutesToday = (task: Task | undefined, today = todayDateString()): number => {
  if (!task?.timeLog) return 0;
  return task.timeLog
    .filter((entry) => entry.at.slice(0, 10) === today)
    .reduce((sum, entry) => sum + entry.minutes, 0);
};

export const clampMinutes = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, Math.round(value)));

// #endregion
