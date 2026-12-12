import type { Task, TaskPriority } from './types';

export type Importance = 0 | 1 | 2 | 3 | 4 | 5;

export const NO_IMPORTANCE: Importance = 0;

export const IMPORTANCE_LEVELS: readonly Importance[] = [0, 1, 2, 3, 4, 5];

export const DEFAULT_IMPORTANCE: Importance = 3;

export const IMPORTANCE_LABEL_KEY: Record<Importance, string> = {
  0: 'importance.0',
  1: 'importance.1',
  2: 'importance.2',
  3: 'importance.3',
  4: 'importance.4',
  5: 'importance.5',
};

export const IMPORTANCE_DOT_CLASS: Record<Importance, string> = {
  0: 'bg-transparent',
  1: 'bg-magy-muted/60',
  2: 'bg-magy-muted',
  3: 'bg-magy-warning',
  4: 'bg-orange-400',
  5: 'bg-magy-error',
};

const IMPORTANCE_OF_PRIORITY: Record<TaskPriority, Importance> = { LOW: 2, MEDIUM: 3, HIGH: 4 };

export const importanceOf = (task: Pick<Task, 'importance' | 'priority'>): Importance =>
  task.importance ?? IMPORTANCE_OF_PRIORITY[task.priority];

export const priorityOfImportance = (importance: Importance): TaskPriority => {
  if (importance >= 4) return 'HIGH';
  if (importance === 3) return 'MEDIUM';
  return 'LOW';
};
