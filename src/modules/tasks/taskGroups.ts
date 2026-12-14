import { addDays, toDateString } from './dateUtils';
import { TaskGroupKey, TaskSort } from './types';
import type { Task, TaskGroup } from './types';

const groupOf = (task: Task, today: string, tomorrow: string): TaskGroupKey => {
  if (task.isArchived) return TaskGroupKey.Archived;
  if (task.isCompleted) return TaskGroupKey.Done;
  if (!task.dueDate) return TaskGroupKey.Unscheduled;
  if (task.dueDate < today) return TaskGroupKey.Overdue;
  if (task.dueDate === today) return TaskGroupKey.Today;
  return task.dueDate === tomorrow ? TaskGroupKey.Tomorrow : TaskGroupKey.Later;
};

export const taskGroupsOf = (tasks: readonly Task[], sort: TaskSort): TaskGroup[] => {
  const today = toDateString(new Date());
  const tomorrow = toDateString(addDays(new Date(), 1));
  return Object.values(TaskGroupKey).map((key) => {
    const group = tasks.filter((task) => groupOf(task, today, tomorrow) === key);
    if (key === TaskGroupKey.Later && sort === TaskSort.Created) {
      group.sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
    }
    if (key === TaskGroupKey.Done) {
      group.sort((a, b) => (b.completedAt ?? b.dueDate ?? '').localeCompare(a.completedAt ?? a.dueDate ?? ''));
    }
    return { key, tasks: group };
  });
};
