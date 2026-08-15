import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Task, TaskType, TaskPriority, TaskRecurrence } from '../modules/tasks/types';

/**
 * Zustand `persist` stores state as JSON, so Date fields come back as ISO strings
 * after rehydration. Normalize them back to real Date objects.
 */
const parseDate = (value: unknown): Date | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (value instanceof Date) return isNaN(value.getTime()) ? undefined : value;
  const parsed = new Date(String(value));
  return isNaN(parsed.getTime()) ? undefined : parsed;
};

const normalizeTaskDates = (task: Task): Task => ({
  ...task,
  createdAt: parseDate(task.createdAt) ?? new Date(),
  dueDate: parseDate(task.dueDate),
});

interface TaskState {
  tasks: Task[];
  addTask: (
    title: string,
    type: TaskType,
    priority: TaskPriority,
    subtaskTitles?: string[],
    dueDate?: Date,
    recurrence?: TaskRecurrence
  ) => void;
  toggleTask: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  postponeTask: (taskId: string, newDueDate: Date) => void;
  deleteTask: (taskId: string) => void;
  updateTask: (
    taskId: string,
    updates: Partial<Pick<Task, 'title' | 'subtasks' | 'dueDate'>>
  ) => void;
  moveSubtask: (taskId: string, subtaskId: string, direction: 'up' | 'down') => void;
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
          createdAt: new Date(),
          subtasks: [
            { id: 's1', title: 'Створити схему повернення та збереження', isCompleted: true, order: 1 },
            { id: 's2', title: 'Підключити Local-First Sync Engine', isCompleted: false, order: 2 },
            { id: 's3', title: 'Протестувати роботу без мережі', isCompleted: false, order: 3 },
          ],
        },
      ],

      addTask: (title, type, priority, subtaskTitles = [], dueDate, recurrence) =>
        set((state) => {
          const newTask: Task = {
            id: crypto.randomUUID(),
            title,
            type,
            priority,
            dueDate,
            recurrence,
            isCompleted: false,
            postponeCount: 0,
            createdAt: new Date(),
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
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId ? { ...task, isCompleted: !task.isCompleted } : task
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
              alert('Спочатку виконайте попередній крок!');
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

      deleteTask: (taskId) =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== taskId),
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
    }),
    {
      name: 'magy-tasks-storage',
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<TaskState> | undefined;
        const tasks = (persisted?.tasks ?? currentState.tasks).map(normalizeTaskDates);
        return { ...currentState, ...persisted, tasks };
      },
    }
  )
);