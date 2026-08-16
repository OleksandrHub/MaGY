import { create } from 'zustand';
import { toast } from 'sonner';
import type { Task, TaskType, TaskPriority, TaskStatus, HabitRule } from '../modules/tasks/types';
import { useI18nStore } from '../i18n/useI18nStore';
import { computeNextDueDate } from '../modules/tasks/habitRule';
import { addDays, todayDateString, toDateString } from '../modules/tasks/dateUtils';
import { db } from '../lib/db';

/** Demo task shown on the very first run (before any user data exists). */
const seedTasks: Task[] = [
  {
    id: '1',
    title: 'Розгорнути базі даних IndexedDB для MaGY',
    type: 'ONE_TIME',
    priority: 'HIGH',
    isCompleted: false,
    postponeCount: 0,
    createdAt: new Date().toISOString(),
    subtasks: [
      { id: 's1', title: 'Створити схему повернення та збереження', isCompleted: true, order: 1 },
      { id: 's2', title: 'Підключити Local-First Sync Engine', isCompleted: false, order: 2 },
      { id: 's3', title: 'Протестувати роботу без мережі', isCompleted: false, order: 3 },
    ],
  },
];

/** Normalizes a task read from storage (legacy ISO dates → YYYY-MM-DD). */
const normalizeTask = (task: Task): Task => ({
  ...task,
  dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : undefined,
});

/** Reads the pre-Dexie tasks from localStorage (one-time migration). */
const readLegacyTasks = (): Task[] => {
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

interface TaskState {
  tasks: Task[];
  /** Loads tasks from IndexedDB (migrating legacy localStorage on first run). */
  init: () => Promise<void>;
  addTask: (
    title: string,
    type: TaskType,
    priority: TaskPriority,
    subtaskTitles?: string[],
    dueDate?: string,
    habitRule?: HabitRule,
    projectId?: string,
    estimatedMinutes?: number
  ) => void;
  toggleTask: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  /** Moves a ONE_TIME task through TODO → IN_PROGRESS → COMPLETED. */
  setTaskStatus: (taskId: string, status: TaskStatus) => void;
  postponeTask: (taskId: string, newDueDate?: string) => void;
  completeEventTask: (taskId: string, newDueDate?: string) => void;
  deleteTask: (taskId: string) => void;
  /** Hides the decompose suggestion for a task without changing its data. */
  dismissDecomposeHint: (taskId: string) => void;
  updateTask: (
    taskId: string,
    updates: Partial<Pick<Task, 'title' | 'subtasks' | 'dueDate' | 'habitRule' | 'projectId' | 'estimatedMinutes'>>
  ) => void;
  /** Removes the project binding from all its tasks (used when a project is deleted). */
  unlinkProject: (projectId: string) => void;
  /**
   * Moves a task to a new day/time (calendar drag-and-drop). Silent on purpose:
   * a drag is a continuous gesture and should not spam success toasts.
   */
  moveTaskDate: (taskId: string, dueDate: string | undefined, scheduledTime?: string) => void;
  moveSubtask: (taskId: string, subtaskId: string, direction: 'up' | 'down') => void;
  /** Moves a subtask to a concrete index (drag-and-drop). */
  moveSubtaskToIndex: (taskId: string, subtaskId: string, targetIndex: number) => void;
}

/**
 * Task store backed by the Dexie `tasks` table.
 * In-memory state powers the UI (hooks stay unchanged); every mutation is
 * written through to IndexedDB so the app works fully offline.
 */
export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: seedTasks,

  init: async () => {
    const stored = await db.tasks.toArray();
    if (stored.length > 0) {
      set({ tasks: stored.map(normalizeTask) });
      localStorage.removeItem('magy-tasks-storage');
      return;
    }
    const legacy = readLegacyTasks();
    if (legacy.length > 0) {
      await db.tasks.bulkPut(legacy);
      set({ tasks: legacy });
    } else {
      /** First run: persist the seed so deleting it stays deleted across reloads. */
      await db.tasks.bulkPut(get().tasks);
    }
    localStorage.removeItem('magy-tasks-storage');
  },

  addTask: (title, type, priority, subtaskTitles = [], dueDate, habitRule, projectId, estimatedMinutes) => {
    const newTask: Task = {
      id: crypto.randomUUID(),
      title,
      type,
      priority,
      projectId,
      dueDate,
      estimatedMinutes,
      habitRule: type === 'HABIT' ? habitRule : undefined,
      isCompleted: false,
      postponeCount: 0,
      createdAt: new Date().toISOString(),
      subtasks: subtaskTitles.map((st, index) => ({
        id: crypto.randomUUID(),
        title: st,
        isCompleted: false,
        order: index + 1,
      })),
    };
    const tasks = [newTask, ...get().tasks];
    set({ tasks });
    void db.tasks.bulkPut(tasks);
    toast.success(useI18nStore.getState().t('toast.taskCreated'));
  },

  toggleTask: (taskId) => {
    const target = get().tasks.find((task) => task.id === taskId);
    if (!target) return;

    /**
     * A HABIT with a formula: complete the current occurrence and clone it to
     * the next date computed by the Frequency Formula Engine.
     */
    if (target.type === 'HABIT' && target.habitRule && !target.isCompleted) {
      const today = toDateString(new Date());
      const yesterday = toDateString(addDays(new Date(), -1));
      /** Streak continues only when the habit was completed yesterday. */
      const streak = target.lastCompletedDate === yesterday ? (target.streak ?? 0) + 1 : 1;
      const completedCount = (target.completionCount ?? 0) + 1;
      const next = computeNextDueDate(target.habitRule, new Date(), target.completionCount ?? 0);
      const completed: Task = {
        ...target,
        isCompleted: true,
        completionCount: completedCount,
        streak,
        lastCompletedDate: today,
      };
      const tasks = get().tasks.map((task) => (task.id === taskId ? completed : task));

      if (next) {
        const clone: Task = {
          ...target,
          id: crypto.randomUUID(),
          isCompleted: false,
          dueDate: toDateString(next),
          completionCount: completedCount,
          streak,
          lastCompletedDate: today,
          postponeCount: 0,
          createdAt: new Date().toISOString(),
        };
        const index = tasks.findIndex((task) => task.id === taskId);
        tasks.splice(index + 1, 0, clone);
      }

      set({ tasks });
      void db.tasks.bulkPut(tasks);
      return;
    }

    const tasks = get().tasks.map((task) => {
      if (task.id !== taskId) return task;
      const isCompleted = !task.isCompleted;
      /** Keep the ONE_TIME lifecycle in sync with the completion flag. */
      const status: TaskStatus | undefined =
        task.type === 'ONE_TIME' ? (isCompleted ? 'COMPLETED' : 'TODO') : task.status;
      /** Record when the task was completed (calendar retrospective). */
      const completedAt = isCompleted ? todayDateString() : undefined;
      return { ...task, isCompleted, status, completedAt };
    });
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  toggleSubtask: (taskId, subtaskId) => {
    const tasks = get().tasks.map((task) => {
      if (task.id !== taskId) return task;

      const targetIndex = task.subtasks.findIndex((st) => st.id === subtaskId);
      if (targetIndex === -1) return task;

      const canToggle = task.subtasks.slice(0, targetIndex).every((st) => st.isCompleted);

      if (!canToggle && !task.subtasks[targetIndex].isCompleted) {
        alert(useI18nStore.getState().t('task.lockedFirst'));
        return task;
      }

      const updatedSubtasks = task.subtasks.map((st) =>
        st.id === subtaskId ? { ...st, isCompleted: !st.isCompleted } : st
      );

      const allDone = updatedSubtasks.every((st) => st.isCompleted);

      return {
        ...task,
        subtasks: updatedSubtasks,
        isCompleted: allDone,
        /** Completing the last subtask also completes a ONE_TIME task. */
        status: task.type === 'ONE_TIME' && allDone ? 'COMPLETED' : task.status,
      };
    });
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  /**
   * ONE_TIME tasks move through TODO → IN_PROGRESS → COMPLETED; starting or
   * completing also updates isCompleted so filters and archives keep working.
   */
  setTaskStatus: (taskId, status) => {
    const tasks = get().tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            status,
            isCompleted: status === 'COMPLETED',
            /** Record completion for the calendar retrospective. */
            completedAt: status === 'COMPLETED' ? todayDateString() : undefined,
          }
        : task
    );
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  postponeTask: (taskId, newDueDate) => {
    const tasks = get().tasks.map((task) =>
      task.id === taskId
        ? { ...task, postponeCount: task.postponeCount + 1, dueDate: newDueDate }
        : task
    );
    set({ tasks });
    void db.tasks.bulkPut(tasks);
    if (newDueDate) {
      toast.success(useI18nStore.getState().t('toast.taskPostponed'));
    }
  },

  /** Event completed: the task resets and either gets a new date or stays in «Unscheduled». */
  completeEventTask: (taskId, newDueDate) => {
    const tasks = get().tasks.map((task) =>
      task.id === taskId ? { ...task, isCompleted: false, dueDate: newDueDate } : task
    );
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  deleteTask: (taskId) => {
    const tasks = get().tasks.filter((task) => task.id !== taskId);
    set({ tasks });
    // Remove from IndexedDB too — bulkPut only adds/updates, it never deletes.
    void db.tasks.delete(taskId);
    void db.tasks.bulkPut(tasks);
    toast.success(useI18nStore.getState().t('toast.taskDeleted'));
  },

  dismissDecomposeHint: (taskId) => {
    const tasks = get().tasks.map((task) =>
      task.id === taskId ? { ...task, decomposeHintDismissed: true } : task
    );
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  updateTask: (taskId, updates) => {
    const tasks = get().tasks.map((task) => {
      if (task.id !== taskId) return task;

      const nextSubtasks =
        updates.subtasks !== undefined
          ? updates.subtasks.map((st, index) => ({ ...st, order: index + 1 }))
          : task.subtasks;

      return {
        ...task,
        ...updates,
        subtasks: nextSubtasks,
      };
    });
    set({ tasks });
    void db.tasks.bulkPut(tasks);
    toast.success(useI18nStore.getState().t('toast.taskUpdated'));
  },

  unlinkProject: (projectId) => {
    const tasks = get().tasks.map((task) =>
      task.projectId === projectId ? { ...task, projectId: undefined } : task
    );
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  moveSubtask: (taskId, subtaskId, direction) => {
    const tasks = get().tasks.map((task) => {
      if (task.id !== taskId) return task;

      const index = task.subtasks.findIndex((st) => st.id === subtaskId);
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (index === -1 || targetIndex < 0 || targetIndex >= task.subtasks.length) {
        return task;
      }

      const reordered = [...task.subtasks];
      const [moved] = reordered.splice(index, 1);
      reordered.splice(targetIndex, 0, moved);

      return {
        ...task,
        subtasks: reordered.map((st, i) => ({ ...st, order: i + 1 })),
      };
    });
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  moveTaskDate: (taskId, dueDate, scheduledTime) => {
    const tasks = get().tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            dueDate,
            /** When the time slot is dropped, keep it; otherwise clear stale time. */
            scheduledTime: scheduledTime !== undefined ? scheduledTime : task.scheduledTime,
          }
        : task
    );
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  moveSubtaskToIndex: (taskId, subtaskId, targetIndex) => {
    const tasks = get().tasks.map((task) => {
      if (task.id !== taskId) return task;

      const index = task.subtasks.findIndex((st) => st.id === subtaskId);
      if (index === -1) return task;

      const reordered = [...task.subtasks];
      const [moved] = reordered.splice(index, 1);
      const clamped = Math.max(0, Math.min(targetIndex, reordered.length));
      reordered.splice(clamped, 0, moved);

      return {
        ...task,
        subtasks: reordered.map((st, i) => ({ ...st, order: i + 1 })),
      };
    });
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },
}));
