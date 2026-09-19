import type { Project, Task } from '@/types';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { todayDateString } from '@/modules/tasks/dateUtils';
import {
  DUE_KIND_ORDER,
  MAX_BINDABLE_TASKS,
  PomodoroMode,
  SECONDS_PER_MINUTE,
  TaskDueKind,
} from './types';
import type { BindableTask, PomodoroSettings } from './types';

// #region Internal helpers

// A habit series materializes one row per date, all sharing a seriesId. The
// picker must offer the series once — see docs/dev/pomodoro-task-picker.md.
const pickOccurrence = (occurrences: Task[], today: string): Task => {
  const dated = occurrences.filter((task) => task.dueDate);
  const todays = dated.find((task) => task.dueDate === today);
  if (todays) return todays;
  const overdue = dated
    .filter((task) => (task.dueDate ?? '') < today)
    .sort((a, b) => (b.dueDate ?? '').localeCompare(a.dueDate ?? ''));
  if (overdue.length > 0) return overdue[0];
  const upcoming = dated
    .filter((task) => (task.dueDate ?? '') > today)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  return upcoming[0] ?? occurrences[0];
};

// #endregion

// #region Public API

export const dueKindOf = (task: Task, today: string): TaskDueKind => {
  if (!task.dueDate) return TaskDueKind.Unscheduled;
  if (task.dueDate < today) return TaskDueKind.Overdue;
  if (task.dueDate === today) return TaskDueKind.Today;
  return TaskDueKind.Upcoming;
};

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

export const bindableTasks = (
  tasks: Task[],
  projects: Project[],
  today = todayDateString()
): BindableTask[] => {
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const bySeries = new Map<string, Task[]>();
  const singles: Task[] = [];

  tasks.forEach((task) => {
    if (task.isCompleted || task.skipped) return;
    if (task.seriesId) {
      const group = bySeries.get(task.seriesId);
      if (group) group.push(task);
      else bySeries.set(task.seriesId, [task]);
      return;
    }
    singles.push(task);
  });

  const entries: BindableTask[] = [];

  singles.forEach((task) => {
    const project = projectById.get(getTaskProjectIds(task)[0] ?? '');
    entries.push({
      task,
      dueKind: dueKindOf(task, today),
      occurrenceCount: 1,
      projectName: project?.name,
      projectEmoji: project?.emoji,
      projectColor: project?.color,
    });
  });

  bySeries.forEach((occurrences) => {
    const task = pickOccurrence(occurrences, today);
    const project = projectById.get(getTaskProjectIds(task)[0] ?? '');
    entries.push({
      task,
      dueKind: dueKindOf(task, today),
      occurrenceCount: occurrences.length,
      projectName: project?.name,
      projectEmoji: project?.emoji,
      projectColor: project?.color,
    });
  });

  return entries
    .sort((a, b) => {
      const byKind = DUE_KIND_ORDER[a.dueKind] - DUE_KIND_ORDER[b.dueKind];
      if (byKind !== 0) return byKind;
      const byDate = (a.task.dueDate ?? '9999').localeCompare(b.task.dueDate ?? '9999');
      if (byDate !== 0) return byDate;
      return a.task.title.localeCompare(b.task.title);
    })
    .slice(0, MAX_BINDABLE_TASKS);
};

// Two different tasks can share a title, so the picker must show something
// that tells them apart — see docs/dev/pomodoro-task-picker.md.
export const needsDisambiguation = (entries: BindableTask[]): Set<string> => {
  const seen = new Map<string, number>();
  entries.forEach((entry) => {
    const title = entry.task.title.trim().toLowerCase();
    seen.set(title, (seen.get(title) ?? 0) + 1);
  });
  const ambiguous = new Set<string>();
  seen.forEach((count, title) => {
    if (count > 1) ambiguous.add(title);
  });
  return ambiguous;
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
