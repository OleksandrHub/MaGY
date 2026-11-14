import React, { useMemo, useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf } from '@/utils/uiState';
import type { Task } from '@/modules/tasks/types';
import {
  getTaskProjectIds,
  TASK_FILTERS,
  TASK_SORTS,
  TaskFilter,
  TaskSort,
} from '@/modules/tasks/types';
import { collapseHabitSeries, matchesFilter, sortTasks } from '@/modules/tasks/utils';
import { matchesQueryFields } from '@/utils/search';
import { paginate } from '@/utils/paginate';
import { groupTasksByStatus } from '../utils';
import { TaskListCard } from '@/modules/tasks/components/TaskListCard';
import { FilterDropdown } from '@/components/FilterDropdown';
import { Masonry } from '@/components/Masonry';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { SearchIcon } from 'lucide-react';

// #region Types

interface ProjectTasksProps {
  projectId: string;
  // An archived project holds archived tasks — start on the archive filter.
  isArchived: boolean;
}

// #endregion

// #region Component

export const ProjectTasks: React.FC<ProjectTasksProps> = ({ projectId, isArchived }) => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = usePersistedState<TaskFilter>(
    isArchived ? 'projects.tasks.filter.archived' : 'projects.tasks.filter',
    isArchived ? TaskFilter.Archived : TaskFilter.All,
    isOneOf(TaskFilter)
  );
  const [sort, setSort] = usePersistedState<TaskSort>('projects.tasks.sort', TaskSort.Created, isOneOf(TaskSort));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const projectTasks = useMemo(
    () => tasks.filter((task) => getTaskProjectIds(task).includes(projectId)),
    [tasks, projectId]
  );

  const filtered = useMemo(
    () =>
      sortTasks(
        collapseHabitSeries(
          projectTasks.filter(
            (task) =>
              matchesFilter(task, filter) &&
              matchesQueryFields(task, query, (item) => [item.title])
          )
        ),
        sort
      ),
    [projectTasks, filter, query, sort]
  );

  const visible = paginate(filtered, page, pageSize);
  const groups = groupTasksByStatus(visible.items);

  const filterOptions = useMemo(
    () => TASK_FILTERS.map(({ value, labelKey }) => ({ value, label: t(labelKey) })),
    [t]
  );
  const sortOptions = useMemo(
    () => TASK_SORTS.map(({ value, labelKey }) => ({ value, label: t(labelKey) })),
    [t]
  );
  const filterLabel = t(
    TASK_FILTERS.find((option) => option.value === filter)?.labelKey ?? 'tasks.filter.all'
  );
  const sortLabel = t(
    TASK_SORTS.find((option) => option.value === sort)?.labelKey ?? 'tasks.sort.created'
  );

  const groupSections: { key: 'overdue' | 'todo' | 'done'; items: Task[] }[] = [
    { key: 'overdue', items: groups.overdue },
    { key: 'todo', items: groups.todo },
    { key: 'done', items: groups.done },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-magy-muted pointer-events-none" />
        <Input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder={t('projects.tasksSearchPlaceholder')}
          aria-label={t('projects.tasksSearchPlaceholder')}
          className="pl-8 bg-magy-surface-2 border-magy-border text-magy-text"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <FilterDropdown
          triggerLabel={filterLabel}
          options={filterOptions}
          value={filter}
          onChange={(value) => {
            setFilter(value);
            setPage(1);
          }}
        />
        <FilterDropdown
          triggerLabel={sortLabel}
          options={sortOptions}
          value={sort}
          onChange={(value) => {
            setSort(value);
            setPage(1);
          }}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-magy-muted">
          {t(
            query || filter !== TaskFilter.All
              ? 'calendar.taskView.noMatch'
              : 'projects.tasksEmpty'
          )}
        </p>
      ) : (
        groupSections.map(
          (section) =>
            section.items.length > 0 && (
              <div key={section.key} className="flex flex-col gap-2">
                <p className="text-[11px] uppercase text-magy-muted font-bold">
                  {t(`projects.taskGroup.${section.key}`)} · {section.items.length}
                </p>
                <Masonry>
                  {section.items.map((task) => (
                    <TaskListCard key={task.id} task={task} />
                  ))}
                </Masonry>
              </div>
            )
        )
      )}

      {filtered.length > pageSize && (
        <Pagination
          total={filtered.length}
          page={visible.page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      )}
    </div>
  );
};

// #endregion
