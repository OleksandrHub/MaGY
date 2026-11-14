import type { Task } from './types';

// Archives or restores tasks. A habit moves as a whole series: archiving stops
// it, restoring brings every date back so it can be extended again.
// Returns the new list plus only the rows that actually changed.
export const changeArchiveState = (
  tasks: Task[],
  ids: ReadonlySet<string>,
  archived: boolean
): { tasks: Task[]; changed: Task[] } => {
  const seriesIds = new Set(
    tasks
      .filter((task) => ids.has(task.id) && task.type === 'HABIT' && task.seriesId)
      .map((task) => task.seriesId as string)
  );
  const archivedAt = archived ? new Date().toISOString() : undefined;
  const changed: Task[] = [];
  const next = tasks.map((task) => {
    const selected =
      ids.has(task.id) || (task.seriesId !== undefined && seriesIds.has(task.seriesId));
    if (!selected || !!task.isArchived === archived) return task;
    const updated = { ...task, isArchived: archived, archivedAt };
    changed.push(updated);
    return updated;
  });
  return { tasks: next, changed };
};
