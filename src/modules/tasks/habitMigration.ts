import type { HabitRule, Task } from './types';
import { TaskStatus } from './types';
import { representativeOf } from '@/modules/planner/candidates';

const DAYS_PER_WEEK = 7;
const MIN_TIMES = 1;

export interface HabitMigration {
  tasks: Task[];
  changed: Task[];
  taskIdMap: Map<string, string>;
  converted: number;
}

const timesFromRule = (rule?: HabitRule): number => {
  switch (rule?.formulaType) {
    case 'EVERY_N_DAYS':
      return Math.max(MIN_TIMES, Math.ceil(DAYS_PER_WEEK / Math.max(1, rule.intervalValue ?? 1)));
    case 'WEEKDAYS':
      return Math.max(MIN_TIMES, rule.selectedWeekdays?.length ?? MIN_TIMES);
    default:
      return MIN_TIMES;
  }
};

const recurringFrom = (series: Task[], newId: string, now: string): Task => {
  const base = representativeOf(series);
  return {
    ...base,
    id: newId,
    type: 'ONE_TIME',
    status: TaskStatus.Todo,
    timesPerWeek: base.timesPerWeek || timesFromRule(base.habitRule),
    seriesId: undefined,
    habitRule: undefined,
    dueDate: undefined,
    scheduledTime: undefined,
    completedAt: undefined,
    skipped: undefined,
    skippedAt: undefined,
    completionCount: undefined,
    streak: undefined,
    lastCompletedDate: undefined,
    blockFacts: undefined,
    isArchived: undefined,
    archivedAt: undefined,
    isCompleted: false,
    postponeCount: 0,
    subtasks: base.subtasks.map((subtask) => ({ ...subtask, isCompleted: false })),
    createdAt: now,
  };
};

export const migrateHabits = (tasks: Task[], newId: () => string, now = new Date().toISOString()): HabitMigration => {
  const seriesById = new Map<string, Task[]>();
  for (const task of tasks) {
    if (task.type !== 'HABIT' || !task.seriesId || task.isArchived) continue;
    seriesById.set(task.seriesId, [...(seriesById.get(task.seriesId) ?? []), task]);
  }

  const taskIdMap = new Map<string, string>();
  const created: Task[] = [];
  for (const series of seriesById.values()) {
    const id = newId();
    created.push(recurringFrom(series, id, now));
    for (const occurrence of series) taskIdMap.set(occurrence.id, id);
  }

  const archived: Task[] = [];
  const next = tasks.map((task) => {
    if (!taskIdMap.has(task.id)) return task;
    const updated = { ...task, isArchived: true, archivedAt: now };
    archived.push(updated);
    return updated;
  });

  return {
    tasks: [...next, ...created],
    changed: [...archived, ...created],
    taskIdMap,
    converted: created.length,
  };
};
