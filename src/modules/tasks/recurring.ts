import type { Task } from './types';

export const isRecurringTask = (task: Task): boolean =>
  task.type === 'ONE_TIME' && !task.isCompleted && ((task.timesPerWeek ?? 0) > 0 || (task.weeklyMinutes ?? 0) > 0);
