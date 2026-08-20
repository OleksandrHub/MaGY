import React, { useMemo, useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { TaskCard } from './components/TaskCard';
import { CreateTaskModal } from './components/CreateTaskModal';
import { DayCapacity } from './components/DayCapacity';
import { FilterDropdown, type FilterOption } from './components/FilterDropdown';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import type { Task } from './types';
import { getTaskProjectIds } from './types';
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

const TIPS: string[] = ['tasks.tip', 'tasks.tip2', 'tasks.tip3'];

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

/**
 * Collapses a habit series to its current occurrence: each materialized date
 * is a separate task (see useTaskStore), but the list must show only the
 * earliest non-completed one — future dates live in the Calendar module.
 */
const collapseHabitSeries = (tasks: Task[]): Task[] => {
  const currentBySeries = new Map<string, string>();
  for (const task of tasks) {
    if (!task.seriesId || task.isCompleted) continue;
    const current = currentBySeries.get(task.seriesId);
    if (!current || (task.dueDate ?? '') < (tasks.find((t) => t.id === current)?.dueDate ?? '')) {
      currentBySeries.set(task.seriesId, task.id);
    }
  }
  return tasks.filter((task) => {
    if (!task.seriesId) return true;
    /** Completed occurrences keep showing in the Completed filter (archive). */
    if (task.isCompleted) return true;
    return currentBySeries.get(task.seriesId) === task.id;
  });
};

const compareDueDates = (a: Task, b: Task): number => {
  if (!a.dueDate && !b.dueDate) return 0;
  if (!a.dueDate) return 1;
  if (!b.dueDate) return -1;
  return a.dueDate.localeCompare(b.dueDate);
};

/**
 * Sorts the task list. Completed tasks always sink to the bottom (in every
 * filter and every sort), so the active work is always at the top; within
 * each group the chosen comparator applies.
 */
const sortTasks = (tasks: Task[], sort: TaskSort): Task[] => {
  const comparator = (a: Task, b: Task): number => {
    switch (sort) {
      case 'dueDate':
        return compareDueDates(a, b);
      case 'priority': {
        const rankDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (rankDiff !== 0) return rankDiff;
        const dateDiff = compareDueDates(a, b);
        if (dateDiff !== 0) return dateDiff;
        return b.createdAt.localeCompare(a.createdAt);
      }
      case 'created':
      default:
        /** Stable sort keeps the insertion order (newest first) within groups. */
        return 0;
    }
  };
  return [...tasks].sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
    return comparator(a, b);
  });
};

export const TasksModule: React.FC = () => {
  const { tasks } = useTaskStore();
  const autoArchiveCompleted = useSettingsStore((state) => state.autoArchiveCompleted);
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const t = useT();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [sort, setSort] = useState<TaskSort>('created');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [tipIndex, setTipIndex] = useState(0);
  const [tipDismissed, setTipDismissed] = useState(false);
  const projects = useProjectStore((state) => state.projects);
  const projectOptions = projects.filter((p) => !p.isArchived);

  const visibleTasks = useMemo(
    () =>
      sortTasks(
        collapseHabitSeries(
          tasks.filter(
            (task) =>
              matchesFilter(task, filter) &&
              (projectFilter === 'all' || getTaskProjectIds(task).includes(projectFilter)) &&
              /** Auto-archive: completed tasks are hidden everywhere except the «Completed» tab. */
              !(autoArchiveCompleted && filter !== 'completed' && task.isCompleted)
          )
        ),
        sort
      ),
    [tasks, filter, sort, projectFilter, autoArchiveCompleted]
  );

  return (
    <div>
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">
        {t('tasks.title')}
      </h2>

      {guidedMode && !tipDismissed && (
        <GuidedTip
          messageKey={TIPS[tipIndex % TIPS.length]}
          onNext={() => setTipIndex((i) => (i + 1) % TIPS.length)}
          onDismiss={() => setTipDismissed(true)}
        />
      )}

      <CreateTaskModal />

      {/** Time Budgeting: today's load vs the free focus budget. */}
      <DayCapacity />

      <div className="flex flex-wrap gap-1 mb-4 border-b border-magy-border">
        {FILTERS.map(({ value, labelKey }) => (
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
            {t(labelKey)}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <label className="text-xs text-magy-muted">{t('tasks.sort.label')}</label>
        <FilterDropdown
          triggerLabel={t(SORT_OPTIONS.find((o) => o.value === sort)?.labelKey ?? 'tasks.sort.created')}
          options={SORT_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
          value={sort}
          onChange={setSort}
        />

        {projectOptions.length > 0 && (
          <>
            <label className="text-xs text-magy-muted">{t('tasks.filter.project')}</label>
            <FilterDropdown
              triggerLabel={
                projectFilter === 'all'
                  ? t('tasks.filter.projectAll')
                  : (projectOptions.find((p) => p.id === projectFilter)?.emoji ?? '') +
                    ' ' +
                    (projectOptions.find((p) => p.id === projectFilter)?.name ?? '')
              }
              options={[
                { value: 'all', label: t('tasks.filter.projectAll') },
                ...projectOptions.map((project) => ({
                  value: project.id,
                  label: `${project.emoji} ${project.name}`,
                })),
              ] satisfies FilterOption<string>[]}
              value={projectFilter}
              onChange={setProjectFilter}
              contentClassName="max-h-64 overflow-y-auto"
            />
          </>
        )}
      </div>

      {visibleTasks.length === 0 ? (
        <p className="text-magy-muted">{t('tasks.empty')}</p>
      ) : (
        <Masonry>{visibleTasks.map((task) => <TaskCard key={task.id} task={task} />)}</Masonry>
      )}
    </div>
  );
};
