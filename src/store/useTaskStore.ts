import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Task, TaskType, TaskPriority, TaskStatus, HabitRule } from '../modules/tasks/types';
import { useI18nStore } from '../i18n/useI18nStore';
import { computeNextDueDate } from '../modules/tasks/habitRule';
import { addDays, toDateString } from '../modules/tasks/dateUtils';

interface TaskState {
  tasks: Task[];
  addTask: (
    title: string,
    type: TaskType,
    priority: TaskPriority,
    subtaskTitles?: string[],
    dueDate?: string,
    habitRule?: HabitRule,
    projectId?: string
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
    updates: Partial<Pick<Task, 'title' | 'subtasks' | 'dueDate' | 'habitRule' | 'projectId'>>
  ) => void;
  moveSubtask: (taskId: string, subtaskId: string, direction: 'up' | 'down') => void;
  /** Moves a subtask to a concrete index (drag-and-drop). */
  moveSubtaskToIndex: (taskId: string, subtaskId: string, targetIndex: number) => void;
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set) => ({
      tasks: [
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
      ],

      addTask: (title, type, priority, subtaskTitles = [], dueDate, habitRule, projectId) =>
        set((state) => {
          const newTask: Task = {
            id: crypto.randomUUID(),
            title,
            type,
            priority,
            projectId,
            dueDate,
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
          return { tasks: [newTask, ...state.tasks] };
        }),

      toggleTask: (taskId) =>
        set((state) => {
          const target = state.tasks.find((task) => task.id === taskId);
          if (!target) return state;

          // A HABIT with a formula: complete the current occurrence and clone it
          // to the next date computed by the Frequency Formula Engine.
          if (target.type === 'HABIT' && target.habitRule && !target.isCompleted) {
            const today = toDateString(new Date());
            const yesterday = toDateString(addDays(new Date(), -1));
            // Streak continues only when the habit was completed yesterday.
            const streak =
              target.lastCompletedDate === yesterday ? (target.streak ?? 0) + 1 : 1;
            const completedCount = (target.completionCount ?? 0) + 1;
            const next = computeNextDueDate(target.habitRule, new Date(), target.completionCount ?? 0);
            const completed = {
              ...target,
              isCompleted: true,
              completionCount: completedCount,
              streak,
              lastCompletedDate: today,
            };
            const tasks = state.tasks.map((task) => (task.id === taskId ? completed : task));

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
              const index = tasks.findIndex((t) => t.id === taskId);
              tasks.splice(index + 1, 0, clone);
            }

            return { tasks };
          }

          return {
            tasks: state.tasks.map((task) => {
              if (task.id !== taskId) return task;
              const isCompleted = !task.isCompleted;
              // Keep the ONE_TIME lifecycle in sync with the completion flag.
              const status: TaskStatus | undefined =
                task.type === 'ONE_TIME' ? (isCompleted ? 'COMPLETED' : 'TODO') : task.status;
              return { ...task, isCompleted, status };
            }),
          };
        }),

      // ONE_TIME tasks move through TODO → IN_PROGRESS → COMPLETED; starting or
      // completing also updates isCompleted so filters and archives keep working.
      setTaskStatus: (taskId, status) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? { ...task, status, isCompleted: status === 'COMPLETED' }
              : task
          ),
        })),

      toggleSubtask: (taskId, subtaskId) =>
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== taskId) return task;

            const targetIndex = task.subtasks.findIndex((st) => st.id === subtaskId);
            if (targetIndex === -1) return task;

            const canToggle = task.subtasks
              .slice(0, targetIndex)
              .every((st) => st.isCompleted);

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
              // Completing the last subtask also completes a ONE_TIME task.
              status: task.type === 'ONE_TIME' && allDone ? 'COMPLETED' : task.status,
            };
          }),
        })),

      postponeTask: (taskId, newDueDate) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? { ...task, postponeCount: task.postponeCount + 1, dueDate: newDueDate }
              : task
          ),
        })),

      // Event completed: the task resets and either gets a new date or stays in «Unscheduled»
      completeEventTask: (taskId, newDueDate) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? { ...task, isCompleted: false, dueDate: newDueDate }
              : task
          ),
        })),

      deleteTask: (taskId) =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== taskId),
        })),

      dismissDecomposeHint: (taskId) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId ? { ...task, decomposeHintDismissed: true } : task
          ),
        })),

      updateTask: (taskId, updates) =>
        set((state) => ({
          tasks: state.tasks.map((task) => {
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
          }),
        })),

      moveSubtask: (taskId, subtaskId, direction) =>
        set((state) => ({
          tasks: state.tasks.map((task) => {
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
          }),
        })),

      moveSubtaskToIndex: (taskId, subtaskId, targetIndex) =>
        set((state) => ({
          tasks: state.tasks.map((task) => {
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
          }),
        })),
    }),
    {
      name: 'magy-tasks-storage',
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<TaskState> | undefined;
        const tasks = (persisted?.tasks ?? currentState.tasks).map((task) => ({
          ...task,
          // Migration: old dates may be ISO with time — trim to YYYY-MM-DD
          dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : undefined,
        }));
        return { ...currentState, ...persisted, tasks };
      },
    }
  )
);
