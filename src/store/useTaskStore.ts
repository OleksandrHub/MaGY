import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Task, TaskType, TaskPriority } from '../modules/tasks/types';

interface TaskState {
  tasks: Task[];
  addTask: (title: string, type: TaskType, priority: TaskPriority, subtaskTitles?: string[]) => void;
  toggleTask: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  postponeTask: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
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

      addTask: (title, type, priority, subtaskTitles = []) =>
        set((state) => {
          const newTask: Task = {
            id: crypto.randomUUID(),
            title,
            type,
            priority,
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

      postponeTask: (taskId) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? { ...task, postponeCount: task.postponeCount + 1 }
              : task
          ),
        })),

      deleteTask: (taskId) =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== taskId),
        })),
    }),
    { name: 'magy-tasks-storage' }
  )
);