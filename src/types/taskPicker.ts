import type { Task } from '@/modules/tasks/types';
import type { ProjectColor } from '@/modules/projects/types';

// #region Types

export type TaskDueKind = (typeof TaskDueKind)[keyof typeof TaskDueKind];

export interface BindableTask {
  task: Task;
  dueKind: TaskDueKind;
  occurrenceCount: number;
  projectName?: string;
  projectEmoji?: string;
  projectColor?: ProjectColor;
}

export interface BindableTaskOptions {
  includeCompleted?: boolean;
}

// #endregion

// #region Constants

export const TaskDueKind = {
  Overdue: 'overdue',
  Today: 'today',
  Upcoming: 'upcoming',
  Unscheduled: 'unscheduled',
  Completed: 'completed',
} as const;

export const DUE_KIND_ORDER: Record<TaskDueKind, number> = {
  [TaskDueKind.Overdue]: 0,
  [TaskDueKind.Today]: 1,
  [TaskDueKind.Upcoming]: 2,
  [TaskDueKind.Unscheduled]: 3,
  [TaskDueKind.Completed]: 4,
};

export const DUE_KIND_LABEL_KEY: Record<TaskDueKind, string> = {
  [TaskDueKind.Overdue]: 'taskPicker.overdue',
  [TaskDueKind.Today]: 'taskPicker.today',
  [TaskDueKind.Upcoming]: 'taskPicker.upcoming',
  [TaskDueKind.Unscheduled]: 'taskPicker.unscheduled',
  [TaskDueKind.Completed]: 'taskPicker.completed',
};

export const DUE_KIND_CLASS: Record<TaskDueKind, string> = {
  [TaskDueKind.Overdue]: 'text-magy-error-text',
  [TaskDueKind.Today]: 'text-magy-lime-text',
  [TaskDueKind.Upcoming]: 'text-magy-muted',
  [TaskDueKind.Unscheduled]: 'text-magy-muted',
  [TaskDueKind.Completed]: 'text-magy-lime-text',
};

export const PICKER_PAGE_SIZE = 5;

// #endregion
