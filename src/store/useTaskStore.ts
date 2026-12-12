import { create } from 'zustand';
import { toast } from 'sonner';
import type { Task, TaskType, TaskPriority, TaskStatus, HabitRule, TimeBlock, BlockFact } from '../modules/tasks/types';
import { withTaskProjects, getTaskProjectIds, TaskStatus as TaskStatusValue } from '../modules/tasks/types';
import { actualMinutesOf, plannedMinutesOf } from '../modules/tasks/timeAccounting';
import { useI18nStore } from '../i18n/useI18nStore';
import { useSettingsStore } from '../modules/settings/store/useSettingsStore';
import {
  earliestBlockStart,
  moveBlocksToTime,
  moveSubtaskTo,
  validTimeBlocks,
} from '../modules/tasks/utils';
import { addDays, todayDateString, toDateString } from '../modules/tasks/dateUtils';
import {
  archiveStoppedSeries,
  backfillSeriesIds,
  completeHabitOccurrence,
  recomputeStreaks,
  extendableSeriesIds,
  extendSeriesTo,
  isSeriesStopped,
} from '../modules/tasks/habitSeries';
import { changeArchiveState } from '../modules/tasks/taskArchive';
import { migrateHabits } from '../modules/tasks/habitMigration';
import { useSlotStore } from '../modules/planner/store/useSlotStore';
import { compactOldCompleted, normalizeTask, readLegacyTasks } from '../modules/tasks/taskStorage';
import { db } from '../lib/db';

// Empty default list — no demo data on first run.
const seedTasks: Task[] = [];

const translate = (key: string, params?: Record<string, string | number>): string =>
  useI18nStore.getState().t(key, params);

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
    timeBlocks?: TimeBlock[],
    isRest?: boolean,
    extras?: Pick<Task, 'importance' | 'weeklyMinutes' | 'timesPerWeek' | 'allowedWindow' | 'usesBuffer' | 'isFiller'>
  ) => void;
  // `completedOn` back-dates the completion (calendar retrospective of a past day).
  toggleTask: (taskId: string, completedOn?: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string, completedOn?: string) => void;
  // Moves a ONE_TIME task through TODO → IN_PROGRESS → COMPLETED.
  setTaskStatus: (taskId: string, status: TaskStatus) => void;
  postponeTask: (taskId: string, newDueDate?: string) => void;
  continueTomorrow: (taskId: string) => void;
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
  // Same as extendHabits, but for one habit (the «extend» button on its card).
  extendSeries: (seriesId: string, endDate: string) => number;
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
        | 'isRest'
        | 'importance'
        | 'weeklyMinutes'
        | 'timesPerWeek'
        | 'allowedWindow'
        | 'usesBuffer'
        | 'isFiller'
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
        | 'isRest'
        | 'importance'
        | 'weeklyMinutes'
        | 'timesPerWeek'
        | 'allowedWindow'
        | 'usesBuffer'
        | 'isFiller'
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
  // Re-applies the task rules after a settings change (compacts old completed
  // tasks). Habit series are left alone — only a manual extension adds dates.
  rebalanceSeries: () => void;
  // Deletes every completed task (clears the archive/history).
  clearHistory: () => void;
  // Logs actual time spent on a task (called by the Pomodoro timer). Appends
  // to `timeLog` and increments `actualMinutes`. Silent — no toast spam.
  logTime: (taskId: string, minutes: number) => void;
  recordBlockFact: (taskId: string, blockId: string, fact: BlockFact) => void;
  updateSeriesPlanning: (seriesId: string, updates: Partial<Task>) => void;
  convertHabits: () => number;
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
      translate('toast.timeFreed', {
        saved: task.estimatedMinutes - task.actualMinutes,
      })
    );
  }
};

// Task store backed by the Dexie `tasks` table.
// In-memory state powers the UI (hooks stay unchanged); every mutation is
// written through to IndexedDB so the app works fully offline.
const PLANNING_KEYS = ['importance', 'priority', 'weeklyMinutes', 'timesPerWeek', 'allowedWindow', 'usesBuffer', 'isFiller', 'isRest'] as const;

const planningFieldsOf = (updates: Partial<Task>): Partial<Task> =>
  Object.fromEntries(PLANNING_KEYS.filter((key) => key in updates).map((key) => [key, updates[key]]));

export const useTaskStore = create<TaskState>((set, get) => {
  // Replaces the list and writes the whole list through to IndexedDB.
  const persist = (tasks: Task[]) => {
    const next = recomputeStreaks(tasks, todayDateString());
    set({ tasks: next });
    void db.tasks.bulkPut(next);
  };

  // Same, but writes only the rows that changed (the list can be large).
  const persistChanged = (tasks: Task[], changed: Task[]) => {
    const next = recomputeStreaks(tasks, todayDateString());
    const touched = new Set(changed.map((task) => task.id));
    next.forEach((task, index) => {
      if (task !== tasks[index]) touched.add(task.id);
    });
    set({ tasks: next });
    void db.tasks.bulkPut(next.filter((task) => touched.has(task.id)));
  };

  // Applies `update` to the task with `taskId` and persists.
  const updateOne = (taskId: string, update: (task: Task) => Task) =>
    persist(get().tasks.map((task) => (task.id === taskId ? update(task) : task)));

  // History disabled → a just-completed task is deleted, not archived.
  const dropIfHistoryOff = (tasks: Task[], taskId: string): Task[] => {
    if (useSettingsStore.getState().keepHistory) return tasks;
    void db.tasks.delete(taskId);
    return tasks.filter((task) => task.id !== taskId);
  };

  // Flips the completion flag of a plain task and keeps ONE_TIME status and
  // the calendar's `completedAt` in sync.
  const toggleCompletion = (task: Task, completedOn?: string): Task => {
    const isCompleted = !task.isCompleted;
    const status: TaskStatus | undefined =
      task.type === 'ONE_TIME' ? (isCompleted ? 'COMPLETED' : 'TODO') : task.status;
    const completedAt = isCompleted ? (completedOn ?? todayDateString()) : undefined;
    return { ...task, isCompleted, status, completedAt };
  };

  return {
    tasks: seedTasks,

    init: async () => {
      const stored = await db.tasks.toArray();
      let loaded: Task[];
      if (stored.length > 0) {
        loaded = stored.map(normalizeTask);
      } else {
        const legacy = readLegacyTasks();
        loaded = legacy.length > 0 ? legacy : get().tasks;
      }
      // Each step keeps unchanged rows identical, so a changed row shows up
      // as a different reference at the same index.
      const migrated = recomputeStreaks(
        compactOldCompleted(archiveStoppedSeries(backfillSeriesIds(loaded))),
        todayDateString()
      );
      const dirty = migrated.some((task, i) => task !== loaded[i]);
      // Steady state: skip the full-table rewrite when nothing changed —
      // init runs twice on login (mount + account DB switch) and the bulkPut
      // of every task was the slowest part of startup.
      if (dirty || stored.length === 0) await db.tasks.bulkPut(migrated);
      set({ tasks: migrated });
      localStorage.removeItem('magy-tasks-storage');
    },

    addTask: (title, type, priority, subtaskTitles = [], dueDate, habitRule, projectIds, estimatedMinutes, timeBlocks, isRest, extras) => {
      const blocks = validTimeBlocks(timeBlocks) ?? [];
      const newTask: Task = {
        id: crypto.randomUUID(),
        title,
        type,
        priority,
        ...withTaskProjects(projectIds),
        dueDate,
        estimatedMinutes,
        isRest: isRest || undefined,
        ...extras,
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
      toast.success(translate('toast.taskCreated'));
    },

    toggleTask: (taskId, completedOn) => {
      const target = get().tasks.find((task) => task.id === taskId);
      if (!target) return;

      // A HABIT with a formula: complete this occurrence. Completing never
      // creates the next date — the user extends the series explicitly.
      if (target.type === 'HABIT' && target.habitRule && !target.isCompleted) {
        const completed = completeHabitOccurrence(
          target,
          get().tasks,
          completedOn ?? todayDateString()
        );
        const tasks = get().tasks.map((task) => (task.id === taskId ? completed : task));
        persist(dropIfHistoryOff(tasks, taskId));
        return;
      }

      // A recurring EVENT task never stays completed: archive the finished
      // occurrence in «Completed» and reset the task to «Unscheduled» (a next
      // date can be picked from the TaskCard dialog).
      if (target.type === 'EVENT_TRIGGERED' && !target.isCompleted) {
        get().completeEventTask(taskId, undefined);
        return;
      }

      let tasks = get().tasks.map((task) =>
        task.id === taskId ? toggleCompletion(task, completedOn) : task
      );
      // Celebrate finishing faster than estimated; keep history rules.
      if (tasks.find((task) => task.id === taskId)?.isCompleted) {
        if (target.type !== 'HABIT') celebrateIfEarly(target);
        tasks = dropIfHistoryOff(tasks, taskId);
      }
      persist(tasks);
    },

    toggleSubtask: (taskId, subtaskId, completedOn) => {
      let completedTaskId: string | null = null;
      let tasks = get().tasks.map((task) => {
        if (task.id !== taskId) return task;

        const targetIndex = task.subtasks.findIndex((st) => st.id === subtaskId);
        if (targetIndex === -1) return task;

        // Subtasks are done in order: a later one is locked until the earlier ones are.
        const unlocked = task.subtasks.slice(0, targetIndex).every((st) => st.isCompleted);
        if (!unlocked && !task.subtasks[targetIndex].isCompleted) {
          alert(translate('task.lockedFirst'));
          return task;
        }

        const subtasks = task.subtasks.map((st) =>
          st.id === subtaskId ? { ...st, isCompleted: !st.isCompleted } : st
        );
        // A task completed by hand with unfinished subtasks stays completed.
        const completedByHand = task.isCompleted && !task.subtasks.every((st) => st.isCompleted);
        const isCompleted = subtasks.every((st) => st.isCompleted) || completedByHand;

        // Completing the last subtask also completes a ONE_TIME task.
        if (task.type === 'ONE_TIME' && isCompleted && !task.isCompleted) completedTaskId = task.id;

        return {
          ...task,
          subtasks,
          isCompleted,
          status: task.type === 'ONE_TIME' && isCompleted ? 'COMPLETED' : task.status,
          // Record completion for the calendar retrospective.
          completedAt: isCompleted
            ? task.isCompleted
              ? task.completedAt
              : (completedOn ?? todayDateString())
            : undefined,
        };
      });
      if (completedTaskId) {
        const completed = tasks.find((task) => task.id === completedTaskId);
        if (completed) celebrateIfEarly(completed);
        tasks = dropIfHistoryOff(tasks, completedTaskId);
      }
      persist(tasks);
    },

    updateSeriesPlanning: (seriesId, updates) =>
      persist(
        get().tasks.map((task) => (task.seriesId === seriesId ? { ...task, ...planningFieldsOf(updates) } : task))
      ),

    recordBlockFact: (taskId, blockId, fact) =>
      updateOne(taskId, (task) => ({ ...task, blockFacts: { ...task.blockFacts, [blockId]: fact } })),

    logTime: (taskId, minutes) =>
      updateOne(taskId, (task) => ({
        ...task,
        actualMinutes: (task.actualMinutes ?? 0) + minutes,
        timeLog: [...(task.timeLog ?? []), { minutes, at: new Date().toISOString() }],
      })),

    // ONE_TIME tasks move through TODO → IN_PROGRESS → COMPLETED; starting or
    // completing also updates isCompleted so filters and archives keep working.
    setTaskStatus: (taskId, status) => {
      const target = get().tasks.find((task) => task.id === taskId);
      if (status === 'COMPLETED' && target) celebrateIfEarly(target);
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
      if (status === 'COMPLETED') tasks = dropIfHistoryOff(tasks, taskId);
      persist(tasks);
    },

    continueTomorrow: (taskId) => {
      const today = todayDateString();
      const tomorrow = toDateString(addDays(new Date(), 1));
      updateOne(taskId, (task) => ({
        ...task,
        progressLog: [
          ...(task.progressLog ?? []),
          { date: task.dueDate ?? today, plannedMinutes: plannedMinutesOf(task), actualMinutes: actualMinutesOf(task) },
        ],
        blockFacts: undefined,
        dueDate: tomorrow,
        status: task.type === 'ONE_TIME' ? TaskStatusValue.InProgress : task.status,
      }));
      toast.success(translate('toast.taskContinued'));
    },

    postponeTask: (taskId, newDueDate) => {
      updateOne(taskId, (task) => ({
        ...task,
        postponeCount: task.postponeCount + 1,
        dueDate: newDueDate,
      }));
      if (newDueDate) toast.success(translate('toast.taskPostponed'));
    },

    // Event completed: the finished occurrence is archived in «Completed» (when
    // history is kept) and the task resets to the next occurrence — either on a
    // new date or back in «Unscheduled».
    completeEventTask: (taskId, newDueDate) => {
      const target = get().tasks.find((task) => task.id === taskId);
      if (!target) return;
      let tasks = get().tasks.map((task) =>
        task.id === taskId
          ? { ...task, isCompleted: false, dueDate: newDueDate, completedAt: undefined }
          : task
      );
      if (target.type === 'EVENT_TRIGGERED' && useSettingsStore.getState().keepHistory) {
        celebrateIfEarly(target);
        // The finished occurrence keeps its date so the calendar retrospective shows it.
        const completedCopy: Task = {
          ...target,
          id: crypto.randomUUID(),
          isCompleted: true,
          completedAt: todayDateString(),
          status: undefined,
          // Fresh subtask copies — later edits of the active task stay isolated.
          subtasks: target.subtasks.map((st) => ({ ...st, id: crypto.randomUUID() })),
        };
        tasks = [completedCopy, ...tasks];
      }
      persist(tasks);
    },

    // Skips a habit occurrence: the user does not want to (or cannot) do it,
    // but it is not a miss and must not stay in the active list. The series
    // simply moves on to the next materialized date. A skipped occurrence can
    // no longer be completed, so it leaves the task list for good; the
    // calendar still shows it as ⏭ for the retrospective.
    skipTask: (taskId) => {
      const target = get().tasks.find((task) => task.id === taskId);
      if (!target || target.type !== 'HABIT' || target.isCompleted) return;
      const skipped: Task = { ...target, skipped: true, skippedAt: todayDateString() };
      persistChanged(
        get().tasks.map((task) => (task.id === taskId ? skipped : task)),
        [skipped]
      );
      toast.success(translate('toast.taskSkipped'));
    },

    // Duplicates a task with all its fields (subtasks, date, time, priority,
    // project). The copy is fresh: not completed, no postpone/streak history.
    // Duplicating a habit starts an independent new series from the same rule.
    duplicateTask: (taskId) => {
      const source = get().tasks.find((task) => task.id === taskId);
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
      toast.success(translate('toast.taskDuplicated'));
    },

    // Deletes every occurrence of a habit series (all materialized dates).
    deleteTaskSeries: (seriesId) => {
      const ids = get().tasks.filter((task) => task.seriesId === seriesId).map((task) => task.id);
      if (ids.length === 0) return;
      const tasks = get().tasks.filter((task) => task.seriesId !== seriesId);
      set({ tasks });
      void db.tasks.bulkDelete(ids);
      void db.tasks.bulkPut(tasks);
      toast.success(translate('toast.seriesDeleted'));
    },

    deleteTask: (taskId) => {
      const tasks = get().tasks.filter((task) => task.id !== taskId);
      set({ tasks });
      // Remove from IndexedDB too — bulkPut only adds/updates, it never deletes.
      void db.tasks.delete(taskId);
      void db.tasks.bulkPut(tasks);
      toast.success(translate('toast.taskDeleted'));
    },

    dismissDecomposeHint: (taskId) =>
      updateOne(taskId, (task) => ({ ...task, decomposeHintDismissed: true })),

    updateTask: (taskId, updates) => {
      const blocks = validTimeBlocks(updates.timeBlocks);
      updateOne(taskId, (task) => ({
        ...task,
        ...updates,
        ...(updates.projectIds !== undefined ? withTaskProjects(updates.projectIds) : {}),
        subtasks:
          updates.subtasks !== undefined
            ? updates.subtasks.map((st, index) => ({ ...st, order: index + 1 }))
            : task.subtasks,
        ...(blocks !== undefined
          ? { timeBlocks: blocks, scheduledTime: earliestBlockStart(blocks) }
          : {}),
      }));
      toast.success(translate('toast.taskUpdated'));
    },

    updateTaskSeries: (seriesId, updates) => {
      const blocks = validTimeBlocks(updates.timeBlocks);
      const tasks = get().tasks.map((task) => {
        if (task.seriesId !== seriesId) return task;
        if (task.isCompleted || task.skipped) return { ...task, ...planningFieldsOf(updates) };
        return {
          ...task,
          ...updates,
          ...(updates.projectIds !== undefined ? withTaskProjects(updates.projectIds) : {}),
          // Fresh uncompleted step copies per occurrence (each date stays editable).
          subtasks:
            updates.subtasks !== undefined
              ? updates.subtasks.map((st, index) => ({
                  id: crypto.randomUUID(),
                  title: st.title,
                  isCompleted: false,
                  order: index + 1,
                }))
              : task.subtasks,
          ...(blocks !== undefined
            ? {
                timeBlocks: blocks.map((block) => ({ ...block, id: crypto.randomUUID() })),
                scheduledTime: earliestBlockStart(blocks),
              }
            : {}),
        };
      });
      persist(tasks);
      toast.success(translate('toast.seriesUpdated'));
    },

    unlinkProject: (projectId) =>
      persist(
        get().tasks.map((task) =>
          getTaskProjectIds(task).includes(projectId)
            ? {
                ...task,
                ...withTaskProjects(getTaskProjectIds(task).filter((id) => id !== projectId)),
              }
            : task
        )
      ),

    moveSubtask: (taskId, subtaskId, direction) =>
      updateOne(taskId, (task) => {
        const index = task.subtasks.findIndex((st) => st.id === subtaskId);
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (index === -1 || targetIndex < 0 || targetIndex >= task.subtasks.length) return task;
        return { ...task, subtasks: moveSubtaskTo(task.subtasks, subtaskId, targetIndex) };
      }),

    moveSubtaskToIndex: (taskId, subtaskId, targetIndex) =>
      updateOne(taskId, (task) => ({
        ...task,
        subtasks: moveSubtaskTo(task.subtasks, subtaskId, targetIndex),
      })),

    moveTaskDate: (taskId, dueDate, scheduledTime, anchorStart) =>
      updateOne(taskId, (task) => {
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
      }),

    // Re-applies the task rules after a settings change. Habit series are left
    // alone — only a manual extension may add dates.
    rebalanceSeries: () => persist(compactOldCompleted(get().tasks)),

    extendHabits: (endDate) => {
      let tasks = get().tasks;
      const added: Task[] = [];
      for (const seriesId of extendableSeriesIds(tasks)) {
        const fresh = extendSeriesTo(seriesId, endDate, tasks);
        added.push(...fresh);
        tasks = [...tasks, ...fresh];
      }
      if (added.length === 0) return 0;
      persistChanged(tasks, added);
      return added.length;
    },

    extendSeries: (seriesId, endDate) => {
      const tasks = get().tasks;
      // An archived habit is stopped — see extendableSeriesIds.
      if (isSeriesStopped(tasks, seriesId)) return 0;
      const fresh = extendSeriesTo(seriesId, endDate, tasks);
      if (fresh.length === 0) return 0;
      persistChanged([...tasks, ...fresh], fresh);
      return fresh.length;
    },

    setTaskArchived: (taskId, archived) => {
      const { tasks, changed } = changeArchiveState(get().tasks, new Set([taskId]), archived);
      if (changed.length === 0) return;
      persistChanged(tasks, changed);
      toast.success(translate(archived ? 'toast.taskArchived' : 'toast.taskUnarchived'));
    },

    archiveAll: (taskIds) => {
      const { tasks, changed } = changeArchiveState(get().tasks, new Set(taskIds), true);
      if (changed.length === 0) return 0;
      persistChanged(tasks, changed);
      return changed.length;
    },

    unarchiveAll: (taskIds) => {
      const { tasks, changed } = changeArchiveState(get().tasks, new Set(taskIds), false);
      if (changed.length === 0) return 0;
      persistChanged(tasks, changed);
      return changed.length;
    },

    convertHabits: () => {
      const { tasks, changed, taskIdMap, converted } = migrateHabits(get().tasks, () => crypto.randomUUID());
      if (converted === 0) return 0;
      persistChanged(tasks, changed);
      useSlotStore.getState().remapTaskIds(taskIdMap);
      return converted;
    },

    // Deletes every completed task (clears the archive/history).
    clearHistory: () => {
      const completed = get().tasks.filter((task) => task.isCompleted);
      if (completed.length === 0) {
        toast.info(translate('toast.historyEmpty'));
        return;
      }
      const tasks = get().tasks.filter((task) => !task.isCompleted);
      set({ tasks });
      void db.tasks.bulkDelete(completed.map((task) => task.id));
      void db.tasks.bulkPut(tasks);
      toast.success(translate('toast.historyCleared'));
    },
  };
});
