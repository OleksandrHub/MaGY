import type { Task, TaskTimeContribution } from './types';
import { workBlocks } from './utils';

export const plannedMinutesOf = (task: Task): number => {
  const blocks = workBlocks(task.timeBlocks ?? []);
  if (blocks.length > 0) return blocks.reduce((sum, block) => sum + Math.max(0, block.minutes), 0);
  return task.estimatedMinutes ?? 0;
};

export const actualMinutesOf = (task: Task): number => {
  const blocks = workBlocks(task.timeBlocks ?? []);
  if (blocks.length === 0) return task.actualMinutes ?? (task.isCompleted ? task.estimatedMinutes ?? 0 : 0);
  return blocks.reduce((sum, block) => {
    const fact = task.blockFacts?.[block.id];
    if (fact) return sum + fact.minutes;
    return sum + (task.isCompleted ? block.minutes : 0);
  }, 0);
};

export const timeContributionsOf = (task: Task): TaskTimeContribution[] => [
  ...(task.progressLog ?? []),
  ...(task.dueDate
    ? [{ date: task.dueDate, plannedMinutes: plannedMinutesOf(task), actualMinutes: actualMinutesOf(task) }]
    : []),
];
