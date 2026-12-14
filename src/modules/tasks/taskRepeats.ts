import { toDateString } from './dateUtils';
import type { Task } from './types';
import { getTaskProjectIds } from './types';

const NUMBERING = /(№\s*)?\d+/g;
const LOOSE_EDGES = /^[\s.,:;#-]+|[\s.,:;#-]+$/g;

export const baseNameOf = (title: string): string =>
  title.replace(NUMBERING, ' ').replace(/\s+/g, ' ').replace(LOOSE_EDGES, '') || title.trim();

export const repeatDateOf = (task: Task): string =>
  task.dueDate ?? (task.completedAt ? toDateString(new Date(task.completedAt)) : '');

const repeatKeyOf = (task: Task): string =>
  task.seriesId ??
  [baseNameOf(task.title).toLocaleLowerCase(), task.type, ...getTaskProjectIds(task)].join('|');

export const repeatsOf = (tasks: readonly Task[]): Task[][] => {
  const groups = new Map<string, Task[]>();
  for (const task of tasks) {
    const key = repeatKeyOf(task);
    groups.set(key, [...(groups.get(key) ?? []), task]);
  }
  return [...groups.values()].map((group) => group.sort((a, b) => repeatDateOf(b).localeCompare(repeatDateOf(a))));
};
