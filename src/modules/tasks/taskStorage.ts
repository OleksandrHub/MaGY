import type { Task } from './types';
import { withTaskProjects } from './types';

// Normalizes a task read from storage (legacy ISO dates → YYYY-MM-DD).
export const normalizeTask = (task: Task): Task => {
  const ids =
    task.projectIds && task.projectIds.length > 0
      ? task.projectIds
      : task.projectId
        ? [task.projectId]
        : undefined;
  return {
    ...task,
    ...(ids ? withTaskProjects(ids) : {}),
    dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : undefined,
  };
};

// Reads the pre-Dexie tasks from localStorage (one-time migration).
export const readLegacyTasks = (): Task[] => {
  const raw = localStorage.getItem('magy-tasks-storage');
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    const list: Task[] = Array.isArray(parsed) ? parsed : (parsed?.state?.tasks ?? []);
    return list.map(normalizeTask);
  } catch {
    return [];
  }
};

