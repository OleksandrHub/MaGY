import React, { useMemo, useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { TaskCard } from './components/TaskCard';
import { CreateTaskModal } from './components/CreateTaskModal';
import { DayCapacity } from './components/DayCapacity';
import { Masonry } from '@/components/Masonry';
import type { Task } from './types';
import { todayDateString } from './dateUtils';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, XIcon } from 'lucide-react';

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
              (projectFilter === 'all' || task.projectId === projectFilter) &&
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
        <div className="mb-4 p-3 bg-magy-surface-2 border border-magy-border rounded-lg text-xs text-magy-muted flex items-center justify-between gap-2">
          <span>💡 {t(TIPS[tipIndex % TIPS.length])}</span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setTipIndex((i) => (i + 1) % TIPS.length)}
              aria-label={t('tasks.tip.next')}
              title={t('tasks.tip.next')}
              className="cursor-pointer p-1 text-magy-muted hover:text-magy-lime-text"
            >
              <ArrowRightIcon size={14} />
            </button>
            <button
              type="button"
              onClick={() => setTipDismissed(true)}
              aria-label={t('tasks.tip.dismiss')}
              title={t('tasks.tip.dismiss')}
              className="cursor-pointer p-1 text-magy-muted hover:text-magy-text"
            >
              <XIcon size={14} />
            </button>
          </div>
        </div>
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
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className="bg-magy-surface border-magy-border text-magy-text font-body font-normal"
              >
                {t(SORT_OPTIONS.find((o) => o.value === sort)?.labelKey ?? 'tasks.sort.created')}
                <ChevronDownIcon className="size-4" />
              </Button>
            }
          />
          <DropdownMenuContent className="bg-magy-surface border border-magy-border text-magy-text">
            {SORT_OPTIONS.map((option) => (
              <DropdownMenuItem
                key={option.value}
                onClick={() => setSort(option.value)}
                className={cn(
                  'flex items-center justify-between gap-2 cursor-pointer',
                  sort === option.value && 'font-bold text-magy-lime-text'
                )}
              >
                {t(option.labelKey)}
                {sort === option.value && <CheckIcon className="size-4" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {projectOptions.length > 0 && (
          <>
            <label className="text-xs text-magy-muted">{t('tasks.filter.project')}</label>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-magy-surface border-magy-border text-magy-text font-body font-normal"
                  >
                    {projectFilter === 'all'
                      ? t('tasks.filter.projectAll')
                      : projectOptions.find((p) => p.id === projectFilter)?.emoji +
                        ' ' +
                        (projectOptions.find((p) => p.id === projectFilter)?.name ?? '')}
                    <ChevronDownIcon className="size-4" />
                  </Button>
                }
              />
              <DropdownMenuContent className="bg-magy-surface border border-magy-border text-magy-text max-h-64 overflow-y-auto">
                <DropdownMenuItem
                  onClick={() => setProjectFilter('all')}
                  className={cn(
                    'flex items-center justify-between gap-2 cursor-pointer',
                    projectFilter === 'all' && 'font-bold text-magy-lime-text'
                  )}
                >
                  {t('tasks.filter.projectAll')}
                  {projectFilter === 'all' && <CheckIcon className="size-4" />}
                </DropdownMenuItem>
                {projectOptions.map((project) => (
                  <DropdownMenuItem
                    key={project.id}
                    onClick={() => setProjectFilter(project.id)}
                    className={cn(
                      'flex items-center justify-between gap-2 cursor-pointer',
                      projectFilter === project.id && 'font-bold text-magy-lime-text'
                    )}
                  >
                    {project.emoji} {project.name}
                    {projectFilter === project.id && <CheckIcon className="size-4" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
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
