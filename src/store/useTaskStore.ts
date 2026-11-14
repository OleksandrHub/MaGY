import { create } from 'zustand';
import { toast } from 'sonner';
import type { Task, TaskType, TaskPriority, TaskStatus, HabitRule, TimeBlock } from '../modules/tasks/types';
import { withTaskProjects, getTaskProjectIds } from '../modules/tasks/types';
import { useI18nStore } from '../i18n/useI18nStore';
import { useSettingsStore } from '../modules/settings/store/useSettingsStore';
import { computeNextDueDate } from '../modules/tasks/habitRule';
import { earliestBlockStart, moveBlocksToTime } from '../modules/tasks/utils';
import {
  addDays,
  parseDateString,
  todayDateString,
  toDateString,
} from '../modules/tasks/dateUtils';
import { db } from '../lib/db';

// Hard ceiling on dates one manual extension may create per series. The user
// picks the end date, so nothing else bounds this: a daily habit extended to
// «in five years» would otherwise materialize ~1800 rows on a phone.
// See docs/dev/habit-manual-extension.md.
const MAX_EXTEND_OCCURRENCES = 180;

// Generates the habit's occurrences from `fromDate` through `untilDate`
// (YYYY-MM-DD), stopping at `MAX_EXTEND_OCCURRENCES` as a guard.
//
// Every date becomes an independent task (own id + own subtasks) sharing the
// base `seriesId` — so the calendar shows the whole recurrence ahead and each
// date can carry different subtasks. The first date is after `fromDate`.
//
// The loop stops at `untilDate` rather than building the ceiling and letting
// the caller filter: each occurrence allocates a uuid per task plus one per
// subtask, and discarding that work froze the phone —
// see docs/dev/habit-manual-extension.md.
const generateOccurrences = (
  base: Task,
  fromDate: Date,
  startCompletionCount: number,
  untilDate: string
): Task[] => {
  if (!base.habitRule) return [];
  const occurrences: Task[] = [];
  let cursor = fromDate;
  let completionCount = startCompletionCount;
  for (let i = 0; i < MAX_EXTEND_OCCURRENCES; i += 1) {
    const next = computeNextDueDate(base.habitRule, cursor, completionCount);
    if (!next) break;
    if (toDateString(next) > untilDate) break;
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
      // A future date has no time spent yet. The base may be a completed
      // occurrence carrying timeLog/actualMinutes — do NOT copy those, or the
      // logged time would be multiplied across every materialized date.
      actualMinutes: undefined,
      timeLog: undefined,
      // Fresh subtask copies per date — each occurrence is independently editable.
      subtasks: base.subtasks.map((st) => ({ ...st, id: crypto.randomUUID(), isCompleted: false })),
    });
  }
  return occurrences;
};

// Extends one series up to (and including) `endDate`, the date the user picked.
//
// Manual only — the user presses «Extend habits» and chooses how far.
// Nothing here runs on completion, on skip or on startup: automatic top-up
// was removed on purpose, see docs/dev/habit-manual-extension.md.
const extendSeriesTo = (seriesId: string, endDate: string, allTasks: Task[]): Task[] => {
  const base = allTasks.find((t) => t.seriesId === seriesId && t.habitRule);
  if (!base?.habitRule) return [];
  const seriesTasks = allTasks.filter((t) => t.seriesId === seriesId);
  const existingDates = new Set(seriesTasks.map((t) => t.dueDate));
  const latest = seriesTasks
    .filter((t) => t.dueDate)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
    .at(-1);
  // Already materialized through the chosen date — nothing to add.
  if (latest?.dueDate && latest.dueDate >= endDate) return [];
  // Resume after the last materialized date, but never walk up from the past:
  // a series left alone for a month would spend the loop budget on dates that
  // are already behind us and reach the end date with nothing to show.
  const yesterday = toDateString(addDays(new Date(), -1));
  const resumeFrom =
    latest?.dueDate && latest.dueDate > yesterday ? latest.dueDate : yesterday;
  const startCount = latest?.completionCount ?? base.completionCount ?? 0;
  return generateOccurrences(base, parseDateString(resumeFrom), startCount, endDate).filter(
    (t) => t.dueDate !== undefined && !existingDates.has(t.dueDate)
  );
};

// Compacts old completed tasks: once a completed task is older than
// `compactHistoryDays` (settings), its heavy fields (subtasks, timeLog, habit
// rule, description) are stripped so the database stays small on the phone.
// The record itself (date, title, series link, streak) is kept for the
// calendar retrospective.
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

// Empty default list — no demo data on first run.
const seedTasks: Task[] = [];

// Normalizes a task read from storage (legacy ISO dates → YYYY-MM-DD).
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

// Reads the pre-Dexie tasks from localStorage (one-time migration).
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
  // Loads tasks from IndexedDB (migrating legacy localStorage on first run).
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
    timeBlocks?: TimeBlock[]
  ) => void;
  // `completedOn` back-dates the completion (calendar retrospective of a past day).
  toggleTask: (taskId: string, completedOn?: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string, completedOn?: string) => void;
  // Moves a ONE_TIME task through TODO → IN_PROGRESS → COMPLETED.
  setTaskStatus: (taskId: string, status: TaskStatus) => void;
  postponeTask: (taskId: string, newDueDate?: string) => void;
  completeEventTask: (taskId: string, newDueDate?: string) => void;
  // Skips a habit occurrence: it leaves the active list without breaking anything.
  skipTask: (taskId: string) => void;
  // Creates an independent copy of a task (fresh ids, not completed).
  duplicateTask: (taskId: string) => void;
  // Deletes every occurrence of a habit series.
  deleteTaskSeries: (seriesId: string) => void;
  deleteTask: (taskId: string) => void;
  // Hides the decompose suggestion for a task without changing its data.
  dismissDecomposeHint: (taskId: string) => void;
  // Moves a task in or out of the archive; archived tasks are never deleted.
  setTaskArchived: (taskId: string, archived: boolean) => void;
  // Archives every currently visible task — «start over» without losing history.
  archiveAll: (taskIds: string[]) => number;
  // Restores archived tasks back (used when a project leaves the archive).
  unarchiveAll: (taskIds: string[]) => number;
  // Materializes habit dates up to `endDate` (YYYY-MM-DD), the date the user
  // picked in the extend dialog. Manual only.
  extendHabits: (endDate: string) => number;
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
        | 'timeBlocks'
        | 'assigneeUid'
        | 'assigneeName'
      >
    >
  ) => void;
  // Applies template edits (title, project, duration, rule, assignee, steps) to
  // every occurrence of a habit series. Per-occurrence state (due date, own
  // subtask copies, completion/streak data) is preserved.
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
        | 'timeBlocks'
        | 'assigneeUid'
        | 'assigneeName'
      >
    >
  ) => void;
  // Removes the project binding from all its tasks (used when a project is deleted).
  unlinkProject: (projectId: string) => void;
  // Moves a task to a new day/time (calendar drag-and-drop). Silent on purpose:
  // a drag is a continuous gesture and should not spam success toasts.
  // A timed drop also grows or shifts the task's time blocks, so the plan in
  // the task form always matches the calendar — see docs/dev/task-time-blocks.md.
  moveTaskDate: (taskId: string, dueDate: string | undefined, scheduledTime?: string, anchorStart?: string) => void;
  moveSubtask: (taskId: string, subtaskId: string, direction: 'up' | 'down') => void;
  // Moves a subtask to a concrete index (drag-and-drop).
  moveSubtaskToIndex: (taskId: string, subtaskId: string, targetIndex: number) => void;
  // Re-applies the configured «habit tasks ahead» limit to every series:
  // trims excess future occurrences and tops up the shortfall. Called when
  // the user changes the setting.
  rebalanceSeries: () => void;
  // Deletes every completed task (clears the archive/history).
  clearHistory: () => void;
  // Logs actual time spent on a task (called by the Pomodoro timer). Appends
  // to `timeLog` and increments `actualMinutes`. Silent — no toast spam.
  logTime: (taskId: string, minutes: number) => void;
}

// Celebrates finishing a task faster than estimated (Time Budgeting 🎉).
// Fires only when actual time was actually tracked and beat the estimate.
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

// Task store backed by the Dexie `tasks` table.
// In-memory state powers the UI (hooks stay unchanged); every mutation is
// written through to IndexedDB so the app works fully offline.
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
    // Backfill: legacy habits have no seriesId. Give each its own series.
    // No dates are materialized here — extending is manual, see
    // docs/dev/habit-manual-extension.md.
    let dirty = false;
    let withSeries = loaded.map((task) => {
      if (task.type === 'HABIT' && task.habitRule && !task.seriesId) {
        dirty = true;
        return { ...task, seriesId: crypto.randomUUID() };
      }
      return task;
    });
    // Migration: archiving a habit stops the whole series. Older data may hold
    // series where only some dates were archived — finish the job so those
    // habits stay stopped and their leftover dates leave the active list.
    const archivedSeries = new Map<string, string | undefined>();
    for (const task of withSeries) {
      if (task.type === 'HABIT' && task.seriesId && task.isArchived && !archivedSeries.has(task.seriesId)) {
        archivedSeries.set(task.seriesId, task.archivedAt);
      }
    }
    if (archivedSeries.size > 0) {
      withSeries = withSeries.map((task) => {
        if (task.type !== 'HABIT' || !task.seriesId || task.isArchived) return task;
        if (!archivedSeries.has(task.seriesId)) return task;
        dirty = true;
        return {
          ...task,
          isArchived: true,
          archivedAt: archivedSeries.get(task.seriesId) ?? new Date().toISOString(),
        };
      });
    }
    const compacted = compactOldCompleted(withSeries);
    if (compacted.some((task, i) => task !== withSeries[i])) dirty = true;
    withSeries = compacted;
    // Steady state: skip the full-table rewrite when nothing changed —
    // init runs twice on login (mount + account DB switch) and the bulkPut
    // of every task was the slowest part of startup.
    if (dirty || stored.length === 0) await db.tasks.bulkPut(withSeries);
    set({ tasks: withSeries });
    localStorage.removeItem('magy-tasks-storage');
  },

  addTask: (title, type, priority, subtaskTitles = [], dueDate, habitRule, projectIds, estimatedMinutes, timeBlocks) => {
    const blocks = (timeBlocks ?? []).filter((block) => block.start && block.minutes > 0);
    const newTask: Task = {
      id: crypto.randomUUID(),
      title,
      type,
      priority,
      ...withTaskProjects(projectIds),
      dueDate,
      estimatedMinutes,
      timeBlocks: blocks,
      scheduledTime: earliestBlockStart(blocks),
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
    // A habit with a formula becomes a series — but only the base date exists
    // now. Future dates are created solely by «Extend habits», never here:
    // see docs/dev/habit-manual-extension.md.
    const created: Task =
      type === 'HABIT' && habitRule ? { ...newTask, seriesId: crypto.randomUUID() } : newTask;

    set({ tasks: [created, ...get().tasks] });
    void db.tasks.put(created);
    toast.success(useI18nStore.getState().t('toast.taskCreated'));
  },

  toggleTask: (taskId, completedOn) => {
    const target = get().tasks.find((task) => task.id === taskId);
    if (!target) return;

    // A HABIT with a formula: complete the current occurrence of the series.
    // Future occurrences are already materialized (one task per date), so the
    // series is only topped up; the completed occurrence stays in the archive
    // unless the user disabled history.
    if (target.type === 'HABIT' && target.habitRule && !target.isCompleted) {
      const today = completedOn ?? todayDateString();
      const yesterday = toDateString(addDays(parseDateString(today), -1));
      const seriesId = target.seriesId ?? crypto.randomUUID();
      // Streak continues when the last completed occurrence was yesterday.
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

      // No top-up here: completing an occurrence must not silently create the
      // next date. The user extends the week explicitly.
      let tasks = get().tasks.map((task) => (task.id === taskId ? completed : task));

      // History disabled → the completed occurrence is deleted, not archived.
      if (!useSettingsStore.getState().keepHistory) {
        tasks = tasks.filter((t) => t.id !== taskId);
        void db.tasks.delete(taskId);
      }

      set({ tasks });
      void db.tasks.bulkPut(tasks);
      return;
    }

    // A recurring EVENT task never stays completed: archive the finished
    // occurrence in «Completed» and reset the task to «Unscheduled» (a next
    // date can be picked from the TaskCard dialog).
    if (target.type === 'EVENT_TRIGGERED' && !target.isCompleted) {
      get().completeEventTask(taskId, undefined);
      return;
    }

    let tasks = get().tasks.map((task) => {
      if (task.id !== taskId) return task;
      const isCompleted = !task.isCompleted;
      // Keep the ONE_TIME lifecycle in sync with the completion flag.
      const status: TaskStatus | undefined =
        task.type === 'ONE_TIME' ? (isCompleted ? 'COMPLETED' : 'TODO') : task.status;
      // Record when the task was completed (calendar retrospective).
      const completedAt = isCompleted ? (completedOn ?? todayDateString()) : undefined;
      return { ...task, isCompleted, status, completedAt };
    });
    // Celebrate finishing faster than estimated; keep history rules.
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

  toggleSubtask: (taskId, subtaskId, completedOn) => {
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
      // A task completed by hand with unfinished subtasks stays completed.
      const completedByHand = task.isCompleted && !task.subtasks.every((st) => st.isCompleted);
      const isCompleted = allDone || completedByHand;

      // Completing the last subtask also completes a ONE_TIME task.
      if (task.type === 'ONE_TIME' && isCompleted && !task.isCompleted) completedTaskId = task.id;

      return {
        ...task,
        subtasks: updatedSubtasks,
        isCompleted,
        status: task.type === 'ONE_TIME' && isCompleted ? 'COMPLETED' : task.status,
        // Record completion for the calendar retrospective.
        completedAt: isCompleted ? (task.isCompleted ? task.completedAt : (completedOn ?? todayDateString())) : undefined,
      };
    });
    // History disabled → the just-completed task is deleted, not archived.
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

  // ONE_TIME tasks move through TODO → IN_PROGRESS → COMPLETED; starting or
  // completing also updates isCompleted so filters and archives keep working.
  setTaskStatus: (taskId, status) => {
    const completed = get().tasks.find((t) => t.id === taskId);
    if (status === 'COMPLETED' && completed) celebrateIfEarly(completed);
    let tasks = get().tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            status,
            isCompleted: status === 'COMPLETED',
            // Record completion for the calendar retrospective.
            completedAt: status === 'COMPLETED' ? todayDateString() : undefined,
          }
        : task
    );
    // History disabled → a completed task is deleted, not archived.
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

  // Event completed: the finished occurrence is archived in «Completed» (when
  // history is kept) and the task resets to the next occurrence — either on a
  // new date or back in «Unscheduled».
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
      // The finished occurrence keeps its date so the calendar retrospective shows it.
      const completedCopy: Task = {
        ...target,
        id: crypto.randomUUID(),
        isCompleted: true,
        completedAt: today,
        status: undefined,
        // Fresh subtask copies — later edits of the active task stay isolated.
        subtasks: target.subtasks.map((st) => ({ ...st, id: crypto.randomUUID() })),
      };
      tasks = [completedCopy, ...tasks];
    }
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  // Skips a habit occurrence for today: the user does not want to (or cannot)
  // do it, but it is not a miss and must not stay in the active list. The
  // occurrence is marked skipped and the series simply moves on to the next
  // materialized date. Skipped dates still show in the calendar (greyed).
  skipTask: (taskId) => {
    const target = get().tasks.find((t) => t.id === taskId);
    if (!target || target.type !== 'HABIT' || target.isCompleted) return;
    const today = todayDateString();
    // A skipped occurrence can no longer be completed, so it leaves the task
    // list for good; the calendar still shows it as ⏭ for the retrospective.
    const skipped: Task = { ...target, skipped: true, skippedAt: today };
    const tasks = get().tasks.map((task) => (task.id === taskId ? skipped : task));
    set({ tasks });
    void db.tasks.put(skipped);
    toast.success(useI18nStore.getState().t('toast.taskSkipped'));
  },

  // Duplicates a task with all its fields (subtasks, date, time, priority,
  // project). The copy is fresh: not completed, no postpone/streak history.
  // Duplicating a habit starts an independent new series from the same rule.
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
      timeBlocks: (source.timeBlocks ?? []).map((block) => ({ ...block, id: crypto.randomUUID() })),
      subtasks: source.subtasks.map((st) => ({ ...st, id: crypto.randomUUID(), isCompleted: false })),
    };

    // A duplicated habit becomes its own series, starting today (or from its
    // date when future). Only that first date is created — further dates come
    // from «Extend habits», see docs/dev/habit-manual-extension.md.
    const created: Task =
      base.type === 'HABIT' && base.habitRule
        ? {
            ...base,
            seriesId: crypto.randomUUID(),
            dueDate:
              base.dueDate && base.dueDate >= todayDateString()
                ? base.dueDate
                : toDateString(new Date()),
          }
        : base;

    set({ tasks: [created, ...get().tasks] });
    void db.tasks.put(created);
    toast.success(useI18nStore.getState().t('toast.taskDuplicated'));
  },

  // Deletes every occurrence of a habit series (all materialized dates).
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
    const blocks = updates.timeBlocks?.filter((block) => block.start && block.minutes > 0);
    const tasks = get().tasks.map((task) => {
      if (task.id !== taskId) return task;

      const nextSubtasks =
        updates.subtasks !== undefined
          ? updates.subtasks.map((st, index) => ({ ...st, order: index + 1 }))
          : task.subtasks;

      const projectFields =
        updates.projectIds !== undefined ? withTaskProjects(updates.projectIds) : {};

      return {
        ...task,
        ...updates,
        ...projectFields,
        subtasks: nextSubtasks,
        ...(blocks !== undefined
          ? { timeBlocks: blocks, scheduledTime: earliestBlockStart(blocks) }
          : {}),
      };
    });
    set({ tasks });
    void db.tasks.bulkPut(tasks);
    toast.success(useI18nStore.getState().t('toast.taskUpdated'));
  },

  updateTaskSeries: (seriesId, updates) => {
    const blocks = updates.timeBlocks?.filter((block) => block.start && block.minutes > 0);
    const tasks = get().tasks.map((task) => {
      if (task.seriesId !== seriesId) return task;

      if (task.isCompleted || task.skipped) return task;

      // Fresh uncompleted step copies per occurrence (each date stays editable).
      const nextSubtasks =
        updates.subtasks !== undefined
          ? updates.subtasks.map((st, index) => ({
              id: crypto.randomUUID(),
              title: st.title,
              isCompleted: false,
              order: index + 1,
            }))
          : task.subtasks;

      const projectFields =
        updates.projectIds !== undefined ? withTaskProjects(updates.projectIds) : {};

      return {
        ...task,
        ...updates,
        ...projectFields,
        subtasks: nextSubtasks,
        ...(blocks !== undefined
          ? {
              timeBlocks: blocks.map((block) => ({ ...block, id: crypto.randomUUID() })),
              scheduledTime: earliestBlockStart(blocks),
            }
          : {}),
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

  moveTaskDate: (taskId, dueDate, scheduledTime, anchorStart) => {
    const tasks = get().tasks.map((task) => {
      if (task.id !== taskId) return task;
      if (scheduledTime === undefined) return { ...task, dueDate };
      const blocks = moveBlocksToTime(
        task.timeBlocks ?? [],
        scheduledTime,
        task.estimatedMinutes ?? 60,
        anchorStart
      );
      return {
        ...task,
        dueDate,
        timeBlocks: blocks,
        scheduledTime: earliestBlockStart(blocks) ?? scheduledTime,
      };
    });
    set({ tasks });
    void db.tasks.bulkPut(tasks);
  },

  // Re-applies the task rules after a settings change. Habit series are left
  // alone — only a manual extension may add dates.
  rebalanceSeries: () => {
    const compacted = compactOldCompleted(get().tasks);
    set({ tasks: compacted });
    void db.tasks.bulkPut(compacted);
  },

  extendHabits: (endDate) => {
    const tasks = get().tasks;
    // Archiving a habit stops it: a series with ANY archived row is stopped
    // and is never extended, even if some of its rows were restored one by one.
    const stoppedSeries = new Set(
      tasks.filter((t) => t.type === 'HABIT' && t.seriesId && t.isArchived).map((t) => t.seriesId)
    );
    const seriesIds = new Set(
      tasks
        .filter((t) => t.type === 'HABIT' && t.seriesId && !stoppedSeries.has(t.seriesId))
        .map((t) => t.seriesId)
    );
    let next = tasks;
    const added: Task[] = [];
    for (const seriesId of seriesIds) {
      if (!seriesId) continue;
      const fresh = extendSeriesTo(seriesId, endDate, next);
      if (fresh.length > 0) {
        added.push(...fresh);
        next = [...next, ...fresh];
      }
    }
    if (added.length === 0) return 0;
    set({ tasks: next });
    void db.tasks.bulkPut(added);
    return added.length;
  },

  setTaskArchived: (taskId, archived) => {
    const target = get().tasks.find((task) => task.id === taskId);
    if (!target) return;
    const archivedAt = archived ? new Date().toISOString() : undefined;
    // A habit is archived and restored as a whole series: archiving stops it,
    // restoring brings every date back so it can be extended again.
    const seriesId = target.type === 'HABIT' ? target.seriesId : undefined;
    const changed: Task[] = [];
    const tasks = get().tasks.map((task) => {
      const inScope =
        task.id === taskId ||
        (seriesId !== undefined && task.seriesId === seriesId && !!task.isArchived !== archived);
      if (!inScope) return task;
      const next = { ...task, isArchived: archived, archivedAt };
      changed.push(next);
      return next;
    });
    if (changed.length === 0) return;
    set({ tasks });
    void db.tasks.bulkPut(changed);
    toast.success(
      useI18nStore.getState().t(archived ? 'toast.taskArchived' : 'toast.taskUnarchived')
    );
  },

  archiveAll: (taskIds) => {
    const ids = new Set(taskIds);
    if (ids.size === 0) return 0;
    const archivedAt = new Date().toISOString();
    const seriesIds = new Set(
      get()
        .tasks.filter((task) => ids.has(task.id) && task.type === 'HABIT' && task.seriesId)
        .map((task) => task.seriesId as string)
    );
    const changed: Task[] = [];
    const tasks = get().tasks.map((task) => {
      const inScope =
        (ids.has(task.id) || (task.seriesId !== undefined && seriesIds.has(task.seriesId))) &&
        !task.isArchived;
      if (!inScope) return task;
      const next = { ...task, isArchived: true, archivedAt };
      changed.push(next);
      return next;
    });
    if (changed.length === 0) return 0;
    set({ tasks });
    void db.tasks.bulkPut(changed);
    return changed.length;
  },

  unarchiveAll: (taskIds) => {
    const ids = new Set(taskIds);
    if (ids.size === 0) return 0;
    const seriesIds = new Set(
      get()
        .tasks.filter((task) => ids.has(task.id) && task.type === 'HABIT' && task.seriesId)
        .map((task) => task.seriesId as string)
    );
    const changed: Task[] = [];
    const tasks = get().tasks.map((task) => {
      const inScope =
        (ids.has(task.id) || (task.seriesId !== undefined && seriesIds.has(task.seriesId))) &&
        task.isArchived;
      if (!inScope) return task;
      const next = { ...task, isArchived: false, archivedAt: undefined };
      changed.push(next);
      return next;
    });
    if (changed.length === 0) return 0;
    set({ tasks });
    void db.tasks.bulkPut(changed);
    return changed.length;
  },

  // Deletes every completed task (clears the archive/history).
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
