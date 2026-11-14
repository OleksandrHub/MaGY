import type { Task } from './types';
import { withTaskProjects } from './types';
import { addDays, toDateString } from './dateUtils';
import { useSettingsStore } from '../settings/store/useSettingsStore';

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

// Compacts old completed tasks: once a completed task is older than
// `compactHistoryDays` (settings), its heavy fields (subtasks, timeLog, habit
// rule, description) are stripped so the database stays small on the phone.
// The record itself (date, title, series link, streak) is kept for the
// calendar retrospective.
export const compactOldCompleted = (allTasks: Task[]): Task[] => {
  const days = useSettingsStore.getState().compactHistoryDays;
  if (!days || days <= 0) return allTasks;
  const cutoff = toDateString(addDays(new Date(), -days));
  return allTasks.map((task) => {
    if (!task.isCompleted || !task.completedAt || task.completedAt >= cutoff) return task;
    return {
      id: task.id,
      title: task.title,
      type: task.type,
      priority: task.priority,
      projectId: task.projectId,
      projectIds: task.projectIds,
      dueDate: task.dueDate,
      scheduledTime: task.scheduledTime,
      completedAt: task.completedAt,
      skipped: task.skipped,
      skippedAt: task.skippedAt,
      seriesId: task.seriesId,
      streak: task.streak,
      lastCompletedDate: task.lastCompletedDate,
      completionCount: task.completionCount,
      status: task.status,
      isCompleted: true,
      postponeCount: task.postponeCount,
      createdAt: task.createdAt,
      subtasks: [],
    };
  });
};
