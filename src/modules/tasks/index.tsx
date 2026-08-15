import React, { useMemo, useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { TaskCard } from './components/TaskCard';
import { CreateTaskModal } from './components/CreateTaskModal';
import type { Task } from './types';
import { todayDateString } from './dateUtils';
import { cn } from '@/lib/utils';

type TaskFilter = 'all' | 'active' | 'completed' | 'today-overdue' | 'unscheduled';
type TaskSort = 'created' | 'dueDate' | 'priority';

const FILTERS: { value: TaskFilter; labelKey: string }[] = [
  { value: 'all', labelKey: 'tasks.filter.all' },
  { value: 'active', labelKey: 'tasks.filter.active' },
  { value: 'completed', labelKey: 'tasks.filter.completed' },
  { value: 'today-overdue', labelKey: 'tasks.filter.todayOverdue' },
  { value: 'unscheduled', labelKey: 'tasks.filter.unscheduled' },
];

const SORT_OPTIONS: { value: TaskSort; labelKey: string }[] = [
  { value: 'created', labelKey: 'tasks.sort.created' },
  { value: 'dueDate', labelKey: 'tasks.sort.dueDate' },
  { value: 'priority', labelKey: 'tasks.sort.priority' },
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
  const t = useT();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [sort, setSort] = useState<TaskSort>('created');

  const visibleTasks = useMemo(
    () =>
      sortTasks(
        tasks.filter(
          (task) =>
            matchesFilter(task, filter) &&
            // Auto-archive: completed tasks are hidden everywhere except the «Completed» tab
            !(autoArchiveCompleted && filter !== 'completed' && task.isCompleted)
        ),
        sort
      ),
    [tasks, filter, sort, autoArchiveCompleted]
  );

  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">
        {t('tasks.title')}
      </h2>

      <CreateTaskModal />

      <div className="flex gap-1 mb-4 border-b border-magy-border overflow-x-auto">
        {FILTERS.map(({ value, labelKey }) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={cn(
              'px-3 py-2 text-sm font-body transition-colors border-b-2 -mb-px cursor-pointer whitespace-nowrap shrink-0',
              filter === value
                ? 'border-magy-lime-primary text-magy-lime-text font-bold'
                : 'border-transparent text-magy-muted hover:text-magy-text'
            )}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 mb-4">
        <label className="text-xs text-magy-muted" htmlFor="task-sort">
          {t('tasks.sort.label')}
        </label>
        <select
          id="task-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as TaskSort)}
          className="bg-magy-surface border border-magy-border rounded-md p-1.5 text-sm text-magy-text"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.labelKey)}
            </option>
          ))}
        </select>
      </div>

      {visibleTasks.length === 0 ? (
        <p className="text-magy-muted">{t('tasks.empty')}</p>
      ) : (
        visibleTasks.map((task) => <TaskCard key={task.id} task={task} />)
      )}
    </div>
  );
};
