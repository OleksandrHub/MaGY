import { create } from 'zustand';
import { toast } from 'sonner';
import type { Task, TaskType, TaskPriority, TaskStatus, HabitRule } from '../modules/tasks/types';
import { withTaskProjects, getTaskProjectIds } from '../modules/tasks/types';
import { useI18nStore } from '../i18n/useI18nStore';
import { useSettingsStore } from '../modules/settings/store/useSettingsStore';
import { computeNextDueDate } from '../modules/tasks/habitRule';
import { addDays, parseDateString, todayDateString, toDateString } from '../modules/tasks/dateUtils';
import { db } from '../lib/db';

/** How many future habit occurrences are materialized (settings-overridable). */
const defaultAheadCount = (): number => useSettingsStore.getState().habitAheadCount;

/**
 * Generates up to `maxCount` future occurrences of a habit series.
 *
 * Every date becomes an independent task (own id + own subtasks) sharing the
 * base `seriesId` — so the calendar shows the whole recurrence ahead and each
 * date can carry different subtasks. The first date is `fromDate` itself.
 * The count comes from Settings («habit tasks ahead»), default 7.
 */
const generateOccurrences = (
  base: Task,
  fromDate: Date,
  startCompletionCount: number,
  maxCount?: number
): Task[] => {
  if (!base.habitRule) return [];
  const limit = maxCount ?? defaultAheadCount();
  const occurrences: Task[] = [];
  let cursor = fromDate;
  let completionCount = startCompletionCount;
  for (let i = 0; i < limit; i += 1) {
    const next = computeNextDueDate(base.habitRule, cursor, completionCount);
    if (!next) break;
    completionCount += 1;
    cursor = next;
    occurrences.push({
      ...base,
      id: crypto.randomUUID(),
      dueDate: toDateString(next),
      isCompleted: false,
      completedAt: undefined,
      completionCount,
      postponeCount: 0,
      createdAt: new Date().toISOString(),
      /**
       * A future date has no time spent yet. The base may be a completed
       * occurrence carrying timeLog/actualMinutes — do NOT copy those, or the
       * logged time would be multiplied across every materialized date.
       */
      actualMinutes: undefined,
      timeLog: undefined,
      /** Fresh subtask copies per date — each occurrence is independently editable. */
      subtasks: base.subtasks.map((st) => ({ ...st, id: crypto.randomUUID(), isCompleted: false })),
    });
  }
  return occurrences;
};

/**
 * Tops a series up to the configured «ahead» count: generates only the
 * missing occurrences after the latest existing one, skipping dates already
 * materialized. Called after completing/skipping an occurrence, so the list
 * always keeps ~habitAheadCount future tasks and nothing more.
 */
const topUpSeries = (seriesId: string, allTasks: Task[]): Task[] => {
  const base = allTasks.find((t) => t.seriesId === seriesId && t.habitRule);
  if (!base?.habitRule) return [];
  const seriesTasks = allTasks.filter((t) => t.seriesId === seriesId);
  const existingDates = new Set(seriesTasks.map((t) => t.dueDate));
  /** Only active (not completed / not skipped) occurrences count as «ahead». */
  const ahead = seriesTasks.filter((t) => !t.isCompleted && !t.skipped).length;
  const shortfall = Math.max(0, defaultAheadCount() - ahead);
  if (shortfall === 0) return [];
  const latest = seriesTasks
    .filter((t) => t.dueDate)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
    .at(-1);
  const from = latest?.dueDate ? parseDateString(latest.dueDate) : new Date();
  const startCount = latest?.completionCount ?? base.completionCount ?? 0;
  return generateOccurrences(base, from, startCount, shortfall).filter((t) => !existingDates.has(t.dueDate));
};

/**
 * Trims every habit series to the configured «ahead» count (drops the excess
 * future occurrences) and then tops up the shortfall. Used on init and when
 * the user changes the setting, so a series never grows beyond the limit.
 */
const normalizeSeries = (allTasks: Task[]): { tasks: Task[]; deletedIds: string[]; addedCount: number } => {
  let tasks = allTasks;
  const deletedIds: string[] = [];
  let addedCount = 0;
  const seriesIds = new Set(
    tasks.filter((t) => t.type === 'HABIT' && t.seriesId).map((t) => t.seriesId)
  );
  for (const seriesId of seriesIds) {
    if (!seriesId) continue;
    const seriesTasks = tasks.filter((t) => t.seriesId === seriesId);
    const ahead = seriesTasks
      .filter((t) => !t.isCompleted && !t.skipped)
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
    const excess = ahead.slice(defaultAheadCount());
    if (excess.length > 0) {
      const excessIds = new Set(excess.map((t) => t.id));
      deletedIds.push(...excessIds);
      tasks = tasks.filter((t) => !excessIds.has(t.id));
    }
    const added = topUpSeries(seriesId, tasks);
    if (added.length > 0) {
      addedCount += added.length;
      tasks = [...tasks, ...added];
    }
  }
  return { tasks, deletedIds, addedCount };
};

/**
 * Compacts old completed tasks: once a completed task is older than
 * `compactHistoryDays` (settings), its heavy fields (subtasks, timeLog, habit
 * rule, description) are stripped so the database stays small on the phone.
 * The record itself (date, title, series link, streak) is kept for the
 * calendar retrospective.
 */
const compactOldCompleted = (allTasks: Task[]): Task[] => {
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

/** Empty default list — no demo data on first run. */
const seedTasks: Task[] = [];

/** Normalizes a task read from storage (legacy ISO dates → YYYY-MM-DD). */
const normalizeTask = (task: Task): Task => {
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
    projectIds?: string[],
    estimatedMinutes?: number,
    scheduledTime?: string
  ) => void;
  toggleTask: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  /** Moves a ONE_TIME task through TODO → IN_PROGRESS → COMPLETED. */
  setTaskStatus: (taskId: string, status: TaskStatus) => void;
  postponeTask: (taskId: string, newDueDate?: string) => void;
  completeEventTask: (taskId: string, newDueDate?: string) => void;
  /** Skips a habit occurrence: it leaves the active list without breaking anything. */
  skipTask: (taskId: string) => void;
  /** Creates an independent copy of a task (fresh ids, not completed). */
  duplicateTask: (taskId: string) => void;
  /** Deletes every occurrence of a habit series. */
  deleteTaskSeries: (seriesId: string) => void;
  deleteTask: (taskId: string) => void;
  /** Hides the decompose suggestion for a task without changing its data. */
  dismissDecomposeHint: (taskId: string) => void;
  updateTask: (
    taskId: string,
    updates: Partial<
      Pick<
        Task,
        | 'title'
        | 'description'
        | 'subtasks'
        | 'dueDate'
        | 'habitRule'
        | 'priority'
        | 'projectIds'
        | 'estimatedMinutes'
        | 'scheduledTime'
        | 'assigneeUid'
        | 'assigneeName'
      >
    >
  ) => void;
  /**
   * Applies template edits (title, project, duration, rule, assignee, steps) to
   * every occurrence of a habit series. Per-occurrence state (due date, own
   * subtask copies, completion/streak data) is preserved.
   */
  updateTaskSeries: (
    seriesId: string,
    updates: Partial<
      Pick<
        Task,
        | 'title'
        | 'description'
        | 'subtasks'
        | 'habitRule'
        | 'priority'
        | 'projectIds'
        | 'estimatedMinutes'
        | 'scheduledTime'
        | 'assigneeUid'
        | 'assigneeName'
      >
    >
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
  /**
   * Re-applies the configured «habit tasks ahead» limit to every series:
   * trims excess future occurrences and tops up the shortfall. Called when
   * the user changes the setting.
   */
  rebalanceSeries: () => void;
  /** Deletes every completed task (clears the archive/history). */
  clearHistory: () => void;
  /**
   * Logs actual time spent on a task (called by the Pomodoro timer). Appends
   * to `timeLog` and increments `actualMinutes`. Silent — no toast spam.
   */
  logTime: (taskId: string, minutes: number) => void;
}

/**
 * Celebrates finishing a task faster than estimated (Time Budgeting 🎉).
 * Fires only when actual time was actually tracked and beat the estimate.
 */
const celebrateIfEarly = (task: Task) => {
  if (
    task.estimatedMinutes &&
    task.actualMinutes !== undefined &&
    task.actualMinutes < task.estimatedMinutes
  ) {
    toast.success(
      useI18nStore.getState().t('toast.timeFreed', {
        saved: task.estimatedMinutes - task.actualMinutes,
      })
    );
  }
};

/**
 * Task store backed by the Dexie `tasks` table.
 * In-memory state powers the UI (hooks stay unchanged); every mutation is
 * written through to IndexedDB so the app works fully offline.
 */
export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: seedTasks,

  init: async () => {
    let loaded: Task[];
    const stored = await db.tasks.toArray();
    if (stored.length > 0) {
      loaded = stored.map(normalizeTask);
    } else {
      const legacy = readLegacyTasks();
      loaded = legacy.length > 0 ? legacy : get().tasks;
    }
    /**
     * Backfill: legacy habits have no seriesId. Give each its own series and
     * materialize future occurrences so the calendar shows them ahead.
     */
    let dirty = false;
    let withSeries = loaded.map((task) => {
      if (task.type === 'HABIT' && task.habitRule && !task.seriesId) {
        dirty = true;
        return { ...task, seriesId: crypto.randomUUID() };
      }
      return task;
    });
    /** Apply the «ahead» limit + compact old completed tasks on every start. */
    const normalized = normalizeSeries(withSeries);
    if (normalized.addedCount > 0) dirty = true;
    if (normalized.deletedIds.length > 0) {
      dirty = true;
      void db.tasks.bulkDelete(normalized.deletedIds);
    }
    const compacted = compactOldCompleted(normalized.tasks);
    if (compacted.some((task, i) => task !== normalized.tasks[i])) dirty = true;
    withSeries = compacted;
    /** Steady state: skip the full-table rewrite when nothing changed —
     * init runs twice on login (mount + account DB switch) and the bulkPut
     * of every task was the slowest part of startup. */
    if (dirty || stored.length === 0) await db.tasks.bulkPut(withSeries);
    set({ tasks: withSeries });
    localStorage.removeItem('magy-tasks-storage');
  },

  addTask: (title, type, priority, subtaskTitles = [], dueDate, habitRule, projectIds, estimatedMinutes, scheduledTime) => {
    const newTask: Task = {
      id: crypto.randomUUID(),
      title,
      type,
      priority,
      ...withTaskProjects(projectIds),
      dueDate,
      estimatedMinutes,
      scheduledTime,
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
    /**
     * A habit with a formula becomes a series: the base task plus the next
     * occurrences materialized ahead (one task per date, own subtasks). The
     * calendar then shows the whole recurrence at a glance.
     */
    if (type === 'HABIT' && habitRule) {
      const seriesId = crypto.randomUUID();
      const base: Task = { ...newTask, seriesId };
      const from = dueDate ? parseDateString(dueDate) : new Date();
      const occurrences = generateOccurrences(base, from, base.completionCount ?? 0);
      const tasks = [base, ...occurrences, ...get().tasks];
      set({ tasks });
      void db.tasks.bulkPut(tasks);
      toast.success(useI18nStore.getState().t('toast.taskCreated'));
      return;
    }

    const tasks = [newTask, ...get().tasks];
    set({ tasks });
    void db.tasks.bulkPut(tasks);
    toast.success(useI18nStore.getState().t('toast.taskCreated'));
  },

  toggleTask: (taskId) => {
    const target = get().tasks.find((task) => task.id === taskId);
    if (!target) return;

    /**
     * A HABIT with a formula: complete the current occurrence of the series.
     * Future occurrences are already materialized (one task per date), so the
     * series is only topped up; the completed occurrence stays in the archive
     * unless the user disabled history.
     */
    if (target.type === 'HABIT' && target.habitRule && !target.isCompleted) {
      const today = todayDateString();
      const yesterday = toDateString(addDays(new Date(), -1));
      const seriesId = target.seriesId ?? crypto.randomUUID();
      /** Streak continues when the last completed occurrence was yesterday. */
      const completedInSeries = get().tasks
        .filter((t) => t.seriesId === seriesId && t.isCompleted && t.completedAt)
        .sort((a, b) => (a.completedAt ?? '').localeCompare(b.completedAt ?? ''));
      const lastCompleted = completedInSeries.at(-1);
      const streak = lastCompleted?.completedAt === yesterday ? (lastCompleted.streak ?? 0) + 1 : 1;
      const completedCount = (lastCompleted?.completionCount ?? 0) + 1;

      const completed: Task = {
        ...target,
        seriesId,
        isCompleted: true,
        completedAt: today,
        completionCount: completedCount,
        streak,
        lastCompletedDate: today,
      };

      let tasks = get().tasks.map((task) => (task.id === taskId ? completed : task));
      /** Keep the horizon materialized (generate more dates after the latest). */
      const added = topUpSeries(seriesId, tasks);
      if (added.length > 0) tasks = [...tasks, ...added];

      /** History disabled → the completed occurrence is deleted, not archived. */
      if (!useSettingsStore.getState().keepHistory) {
        tasks = tasks.filter((t) => t.id !== taskId);
        void db.tasks.delete(taskId);
      }

      set({ tasks });
      void db.tasks.bulkPut(tasks);
      return;
    }

    /**
     * A recurring EVENT task never stays completed: archive the finished
     * occurrence in «Completed» and reset the task to «Unscheduled» (a next
     * date can be picked from the TaskCard dialog).
     */
    if (target.type === 'EVENT_TRIGGERED' && !target.isCompleted) {
      get().completeEventTask(taskId, undefined);
      return;
    }

    let tasks = get().tasks.map((task) => {
      if (task.id !== taskId) return task;
      const isCompleted = !task.isCompleted;
      /** Keep the ONE_TIME lifecycle in sync with the completion flag. */
      const status: TaskStatus | undefined =
        task.type === 'ONE_TIME' ? (isCompleted ? 'COMPLETED' : 'TODO') : task.status;
      /** Record when the task was completed (calendar retrospective). */
      const completedAt = isCompleted ? todayDateString() : undefined;
      return { ...task, isCompleted, status, completedAt };
    });
    /** Celebrate finishing faster than estimated; keep history rules. */
    const targetAfter = tasks.find((t) => t.id === taskId);
    if (targetAfter?.isCompleted) {
      if (target.type !== 'HABIT') celebrateIfEarly(target);
      if (!useSettingsStore.getState().keepHistory) {
        tasks = tasks.filter((t) => t.id !== taskId);
        void db.tasks.delete(taskId);
      }
    }
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  toggleSubtask: (taskId, subtaskId) => {
    let completedTaskId: string | null = null;
    let tasks = get().tasks.map((task) => {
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

      /** Completing the last subtask also completes a ONE_TIME task. */
      if (task.type === 'ONE_TIME' && allDone) completedTaskId = task.id;

      return {
        ...task,
        subtasks: updatedSubtasks,
        isCompleted: allDone,
        status: task.type === 'ONE_TIME' && allDone ? 'COMPLETED' : task.status,
        /** Record completion for the calendar retrospective. */
        completedAt: allDone ? todayDateString() : undefined,
      };
    });
    /** History disabled → the just-completed task is deleted, not archived. */
    if (completedTaskId) {
      const completed = tasks.find((t) => t.id === completedTaskId);
      if (completed) celebrateIfEarly(completed);
      if (!useSettingsStore.getState().keepHistory) {
        tasks = tasks.filter((t) => t.id !== completedTaskId);
        void db.tasks.delete(completedTaskId);
      }
    }
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  logTime: (taskId, minutes) => {
    const tasks = get().tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            actualMinutes: (task.actualMinutes ?? 0) + minutes,
            timeLog: [...(task.timeLog ?? []), { minutes, at: new Date().toISOString() }],
          }
        : task
    );
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  /**
   * ONE_TIME tasks move through TODO → IN_PROGRESS → COMPLETED; starting or
   * completing also updates isCompleted so filters and archives keep working.
   */
  setTaskStatus: (taskId, status) => {
    const completed = get().tasks.find((t) => t.id === taskId);
    if (status === 'COMPLETED' && completed) celebrateIfEarly(completed);
    let tasks = get().tasks.map((task) =>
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
    /** History disabled → a completed task is deleted, not archived. */
    if (status === 'COMPLETED' && !useSettingsStore.getState().keepHistory) {
      tasks = tasks.filter((t) => t.id !== taskId);
      void db.tasks.delete(taskId);
    }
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

  /**
   * Event completed: the finished occurrence is archived in «Completed» (when
   * history is kept) and the task resets to the next occurrence — either on a
   * new date or back in «Unscheduled».
   */
  completeEventTask: (taskId, newDueDate) => {
    const target = get().tasks.find((t) => t.id === taskId);
    if (!target) return;
    const today = todayDateString();
    const keepHistory = useSettingsStore.getState().keepHistory;
    let tasks = get().tasks.map((task) =>
      task.id === taskId
        ? { ...task, isCompleted: false, dueDate: newDueDate, completedAt: undefined }
        : task
    );
    if (target.type === 'EVENT_TRIGGERED' && keepHistory) {
      celebrateIfEarly(target);
      /** The finished occurrence keeps its date so the calendar retrospective shows it. */
      const completedCopy: Task = {
        ...target,
        id: crypto.randomUUID(),
        isCompleted: true,
        completedAt: today,
        status: undefined,
        /** Fresh subtask copies — later edits of the active task stay isolated. */
        subtasks: target.subtasks.map((st) => ({ ...st, id: crypto.randomUUID() })),
      };
      tasks = [completedCopy, ...tasks];
    }
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  /**
   * Skips a habit occurrence for today: the user does not want to (or cannot)
   * do it, but it is not a miss and must not stay in the active list. The
   * occurrence is marked skipped and the series simply moves on to the next
   * materialized date. Skipped dates still show in the calendar (greyed).
   */
  skipTask: (taskId) => {
    const target = get().tasks.find((t) => t.id === taskId);
    if (!target || target.type !== 'HABIT' || target.isCompleted) return;
    const today = todayDateString();
    const tasks = get().tasks.map((task) =>
      task.id === taskId ? { ...task, skipped: true, skippedAt: today } : task
    );
    set({ tasks });
    void db.tasks.bulkPut(tasks);
    toast.success(useI18nStore.getState().t('toast.taskSkipped'));
  },

  /**
   * Duplicates a task with all its fields (subtasks, date, time, priority,
   * project). The copy is fresh: not completed, no postpone/streak history.
   * Duplicating a habit starts an independent new series from the same rule.
   */
  duplicateTask: (taskId) => {
    const source = get().tasks.find((t) => t.id === taskId);
    if (!source) return;
    const base: Task = {
      ...source,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      isCompleted: false,
      completedAt: undefined,
      skipped: undefined,
      skippedAt: undefined,
      status: source.type === 'ONE_TIME' ? 'TODO' : undefined,
      postponeCount: 0,
      decomposeHintDismissed: false,
      streak: undefined,
      lastCompletedDate: undefined,
      completionCount: undefined,
      seriesId: undefined,
      actualMinutes: undefined,
      timeLog: undefined,
      /** Fresh subtask copies — the duplicate starts from zero. */
      subtasks: source.subtasks.map((st) => ({ ...st, id: crypto.randomUUID(), isCompleted: false })),
    };

    if (base.type === 'HABIT' && base.habitRule) {
      /** A duplicated habit becomes its own series, starting today (or from its date when future). */
      const seriesId = crypto.randomUUID();
      const from =
        base.dueDate && base.dueDate >= todayDateString() ? parseDateString(base.dueDate) : new Date();
      const withSeries: Task = { ...base, seriesId, dueDate: toDateString(from) };
      const occurrences = generateOccurrences(withSeries, from, 0);
      const tasks = [withSeries, ...occurrences, ...get().tasks];
      set({ tasks });
      void db.tasks.bulkPut(tasks);
    } else {
      const tasks = [base, ...get().tasks];
      set({ tasks });
      void db.tasks.bulkPut(tasks);
    }
    toast.success(useI18nStore.getState().t('toast.taskDuplicated'));
  },

  /** Deletes every occurrence of a habit series (all materialized dates). */
  deleteTaskSeries: (seriesId) => {
    const ids = get().tasks.filter((t) => t.seriesId === seriesId).map((t) => t.id);
    if (ids.length === 0) return;
    const tasks = get().tasks.filter((t) => t.seriesId !== seriesId);
    set({ tasks });
    void db.tasks.bulkDelete(ids);
    void db.tasks.bulkPut(tasks);
    toast.success(useI18nStore.getState().t('toast.seriesDeleted'));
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

      /** Keep the legacy `projectId` mirror in sync when `projectIds` changes. */
      const projectFields =
        updates.projectIds !== undefined ? withTaskProjects(updates.projectIds) : {};

      return {
        ...task,
        ...updates,
        ...projectFields,
        subtasks: nextSubtasks,
      };
    });
    set({ tasks });
    void db.tasks.bulkPut(tasks);
    toast.success(useI18nStore.getState().t('toast.taskUpdated'));
  },

  updateTaskSeries: (seriesId, updates) => {
    const tasks = get().tasks.map((task) => {
      if (task.seriesId !== seriesId) return task;

      /**
       * Preserve completed / skipped occurrences exactly as they were so the
       * history stays immutable. Only active occurrences get template changes.
       */
      if (task.isCompleted || task.skipped) return task;

      /** Fresh uncompleted step copies per occurrence (each date stays editable). */
      const nextSubtasks =
        updates.subtasks !== undefined
          ? updates.subtasks.map((st, index) => ({
              id: crypto.randomUUID(),
              title: st.title,
              isCompleted: false,
              order: index + 1,
            }))
          : task.subtasks;

      /** Keep the legacy `projectId` mirror in sync when `projectIds` changes. */
      const projectFields =
        updates.projectIds !== undefined ? withTaskProjects(updates.projectIds) : {};

      /** dueDate is deliberately not in `updates` — each occurrence keeps its date. */
      return {
        ...task,
        ...updates,
        ...projectFields,
        subtasks: nextSubtasks,
      };
    });
    set({ tasks });
    void db.tasks.bulkPut(tasks);
    toast.success(useI18nStore.getState().t('toast.seriesUpdated'));
  },

  unlinkProject: (projectId) => {
    const tasks = get().tasks.map((task) =>
      getTaskProjectIds(task).includes(projectId)
        ? { ...task, ...withTaskProjects(getTaskProjectIds(task).filter((id) => id !== projectId)) }
        : task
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

  /**
   * Re-applies the task rules after a settings change: trims/tops up habit
   * series to the configured «ahead» count and compacts old completed tasks.
   */
  rebalanceSeries: () => {
    const { tasks, deletedIds } = normalizeSeries(get().tasks);
    const compacted = compactOldCompleted(tasks);
    set({ tasks: compacted });
    if (deletedIds.length > 0) void db.tasks.bulkDelete(deletedIds);
    void db.tasks.bulkPut(compacted);
  },

  /** Deletes every completed task (clears the archive/history). */
  clearHistory: () => {
    const completed = get().tasks.filter((t) => t.isCompleted);
    if (completed.length === 0) {
      toast.info(useI18nStore.getState().t('toast.historyEmpty'));
      return;
    }
    const ids = completed.map((t) => t.id);
    const tasks = get().tasks.filter((t) => !t.isCompleted);
    set({ tasks });
    void db.tasks.bulkDelete(ids);
    void db.tasks.bulkPut(tasks);
    toast.success(useI18nStore.getState().t('toast.historyCleared'));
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
