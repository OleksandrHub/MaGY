import type { Task } from '@/modules/tasks/types';
import { todayDateString } from '@/modules/tasks/dateUtils';

// #region Types

export interface TaskStatusGroups {
  overdue: Task[];
  todo: Task[];
  done: Task[];
}

// #endregion

// #region Public API

export const groupTasksByStatus = (tasks: Task[]): TaskStatusGroups => {
  const today = todayDateString();
  const groups: TaskStatusGroups = { overdue: [], todo: [], done: [] };
  for (const task of tasks) {
    if (task.isCompleted) groups.done.push(task);
    else if (task.dueDate && task.dueDate < today) groups.overdue.push(task);
    else groups.todo.push(task);
  }
  return groups;
};

// #endregion
