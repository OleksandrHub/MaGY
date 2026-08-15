import React, { useMemo, useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { TaskCard } from './components/TaskCard';
import { CreateTaskModal } from './components/CreateTaskModal';
import type { Task } from './types';
import { todayDateString } from './dateUtils';
import { cn } from '@/lib/utils';

type TaskFilter = 'all' | 'active' | 'completed' | 'today-overdue' | 'unscheduled';
type TaskSort = 'created' | 'dueDate' | 'priority';

const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: 'all', label: 'Усі' },
  { value: 'active', label: 'Активні' },
  { value: 'completed', label: 'Виконані' },
  { value: 'today-overdue', label: 'Сьогодні / Прострочені' },
  { value: 'unscheduled', label: 'Незаплановані' },
];

const PRIORITY_RANK: Record<Task['priority'], number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

const matchesFilter = (task: Task, filter: TaskFilter): boolean => {
  switch (filter) {
    case 'active':
      return !task.isCompleted;
    case 'completed':
      return task.isCompleted;
    case 'today-overdue':
      return (
        !task.isCompleted &&
        task.dueDate !== undefined &&
        task.dueDate <= todayDateString()
      );
    case 'unscheduled':
      return !task.isCompleted && task.dueDate === undefined;
    case 'all':
    default:
      return true;
  }
};

const compareDueDates = (a: Task, b: Task): number => {
  if (!a.dueDate && !b.dueDate) return 0;
  if (!a.dueDate) return 1;
  if (!b.dueDate) return -1;
  return a.dueDate.localeCompare(b.dueDate);
};

const sortTasks = (tasks: Task[], sort: TaskSort): Task[] => {
  const sorted = [...tasks];
  switch (sort) {
    case 'dueDate':
      return sorted.sort(compareDueDates);
    case 'priority':
      return sorted.sort((a, b) => {
        const rankDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (rankDiff !== 0) return rankDiff;
        const dateDiff = compareDueDates(a, b);
        if (dateDiff !== 0) return dateDiff;
        return b.createdAt.localeCompare(a.createdAt);
      });
    case 'created':
    default:
      return sorted;
  }
};

export const TasksModule: React.FC = () => {
  const { tasks } = useTaskStore();
  const autoArchiveCompleted = useSettingsStore((state) => state.autoArchiveCompleted);
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [sort, setSort] = useState<TaskSort>('created');

  const visibleTasks = useMemo(
    () =>
      sortTasks(
        tasks.filter(
          (task) =>
            matchesFilter(task, filter) &&
            // Автоархів: виконані ховаються з усіх вкладок, крім явної «Виконані»
            !(autoArchiveCompleted && filter !== 'completed' && task.isCompleted)
        ),
        sort
      ),
    [tasks, filter, sort, autoArchiveCompleted]
  );

  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">
        Задачі та Підзадачі
      </h2>

      <CreateTaskModal />

      {/* Фільтри */}
      <div className="flex flex-wrap gap-1 mb-4 border-b border-magy-border">
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={cn(
              'px-3 py-2 text-sm font-body transition-colors border-b-2 -mb-px cursor-pointer',
              filter === value
                ? 'border-magy-lime-primary text-magy-lime-text font-bold'
                : 'border-transparent text-magy-muted hover:text-magy-text'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Сортування */}
      <div className="flex items-center gap-2 mb-4">
        <label className="text-xs text-magy-muted" htmlFor="task-sort">
          Сортувати:
        </label>
        <select
          id="task-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as TaskSort)}
          className="bg-magy-surface border border-magy-border rounded-md p-1.5 text-sm text-magy-text"
        >
          <option value="created">За створенням</option>
          <option value="dueDate">За дедлайном</option>
          <option value="priority">За пріоритетом (High → Low)</option>
        </select>
      </div>

      {visibleTasks.length === 0 ? (
        <p className="text-magy-muted">Список задач порожній.</p>
      ) : (
        visibleTasks.map((task) => <TaskCard key={task.id} task={task} />)
      )}
    </div>
  );
};
