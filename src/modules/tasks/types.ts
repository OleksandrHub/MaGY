export type TaskType = 'ONE_TIME' | 'EVENT_TRIGGERED' | 'HABIT';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskRecurrence = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';

export interface Subtask {
  id: string;
  title: string;
  isCompleted: boolean;
  order: number;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  type: TaskType;
  priority: TaskPriority;
  projectId?: string;
  dueDate?: Date;
  recurrence?: TaskRecurrence;
  isCompleted: boolean;
  subtasks: Subtask[];
  postponeCount: number;
  createdAt: Date;
}