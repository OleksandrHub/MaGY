import { SearchIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Project } from '@/modules/projects/types';
import { PRIMARY_TASK_FILTERS, TASK_FILTERS } from '../types';
import type { Task, TaskFilter, TaskSort } from '../types';
import { TaskFilterMenu } from './TaskFilterMenu';
import { TaskListActions } from './TaskListActions';

interface TasksToolbarProps {
  filter: TaskFilter;
  sort: TaskSort;
  projectFilter: string;
  projects: Project[];
  activeCount: number;
  visibleTasks: Task[];
  summary?: string;
  query: string;
  onQueryChange: (query: string) => void;
  onFilterChange: (filter: TaskFilter) => void;
  onSortChange: (sort: TaskSort) => void;
  onProjectChange: (projectId: string) => void;
}

const TAB_CLASS = 'px-3 py-2 text-sm font-body transition-colors border-b-2 -mb-px';
const ACTIVE_TAB_CLASS = 'border-magy-lime-primary text-magy-lime-text font-bold';

export const TasksToolbar: React.FC<TasksToolbarProps> = ({ visibleTasks, summary, query, onQueryChange, ...menu }) => {
  const t = useT();
  const { filter, onFilterChange } = menu;
  const isSecondaryFilter = !PRIMARY_TASK_FILTERS.some((option) => option.value === filter);

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 mb-6 border-b border-magy-border">
      <div className="flex flex-wrap gap-1">
        {PRIMARY_TASK_FILTERS.map(({ value, labelKey }) => (
          <button
            key={value}
            type="button"
            onClick={() => onFilterChange(value)}
            className={cn(
              TAB_CLASS,
              'cursor-pointer',
              filter === value ? ACTIVE_TAB_CLASS : 'border-transparent text-magy-muted hover:text-magy-text'
            )}
          >
            {t(labelKey)}
          </button>
        ))}
        {isSecondaryFilter && (
          <span className={cn(TAB_CLASS, ACTIVE_TAB_CLASS)}>
            {t(TASK_FILTERS.find((option) => option.value === filter)?.labelKey ?? '')}
          </span>
        )}
      </div>
      <div className="flex w-full sm:w-auto items-center justify-end gap-1 sm:gap-2 pb-1">
        {summary && <span className="hidden sm:inline text-sm text-magy-muted mr-2">{summary}</span>}
        <div className="relative flex-1 min-w-0 sm:flex-none sm:w-64">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-magy-muted" />
          <Input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            aria-label={t('tasks.search')}
            placeholder={t('tasks.search')}
            className="h-8 pl-8 bg-magy-surface border-magy-border text-magy-text"
          />
        </div>
        <TaskListActions filter={filter} visibleTasks={visibleTasks} />
        <TaskFilterMenu {...menu} />
      </div>
    </div>
  );
};
