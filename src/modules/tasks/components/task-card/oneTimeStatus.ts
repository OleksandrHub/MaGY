import type { Task, TaskStatus } from '../../types';

// ONE_TIME tasks move TODO → IN_PROGRESS → COMPLETED; other types are always TODO.
export const getOneTimeStatus = (task: Task): TaskStatus =>
  task.type === 'ONE_TIME' ? (task.status ?? (task.isCompleted ? 'COMPLETED' : 'TODO')) : 'TODO';
