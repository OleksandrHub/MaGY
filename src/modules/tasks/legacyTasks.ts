import type { Task } from './types';
import { TaskStatus } from './types';

export const eventsToOneTime = (tasks: Task[]): Task[] =>
  tasks.map((task) =>
    task.type === 'EVENT_TRIGGERED'
      ? { ...task, type: 'ONE_TIME', status: task.isCompleted ? TaskStatus.Completed : TaskStatus.Todo }
      : task
  );

export const backfillSeriesIds = (tasks: Task[]): Task[] =>
  tasks.map((task) =>
    task.type === 'HABIT' && task.habitRule && !task.seriesId ? { ...task, seriesId: crypto.randomUUID() } : task
  );
