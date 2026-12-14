import React, { useMemo, useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf, isString } from '@/utils/uiState';
import { TaskListCard } from './components/TaskListCard';
import { CreateTaskModal } from './components/CreateTaskModal';
import { ModuleSettingsButton } from '@/components/customization/ModuleSettingsButton';
import { DayCapacity } from './components/DayCapacity';
import { TodayBoard } from './components/today/TodayBoard';
import { useCustomization } from '@/hooks/useCustomization';
import { TASKS_CUSTOMIZATION } from './customization';
import { SleepDayHint } from '@/modules/sleep/components/SleepDayHint';
import { TasksToolbar } from './components/TasksToolbar';
import { TaskListBoard } from './components/list/TaskListBoard';
import { todayBoardOf } from './todayBoard';
import { todayDateString } from './dateUtils';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { collapseHabitSeries, matchesFilter, matchesQuery, sortTasks } from './utils';
import { getTaskProjectIds, PRIMARY_TASK_FILTERS, TaskFilter, TaskSort, TIPS } from './types';
import { ALL_PROJECTS } from './types';

// #region Component

interface TasksModuleProps {
  onOpenSettings?: () => void;
}

export const TasksModule: React.FC<TasksModuleProps> = ({ onOpenSettings }) => {
  const tasks = useTaskStore((state) => state.tasks);
  const autoArchiveCompleted = useSettingsStore((state) => state.autoArchiveCompleted);
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const t = useT();
  const [filter, setFilter] = usePersistedState<TaskFilter>('tasks.filter', TaskFilter.All, isOneOf(TaskFilter));
  const [sort, setSort] = usePersistedState<TaskSort>('tasks.sort', TaskSort.Created, isOneOf(TaskSort));
  const [storedProject, setProjectFilter] = usePersistedState<string>('tasks.project', ALL_PROJECTS, isString);
  const [tipIndex, setTipIndex] = useState(0);
  const [tipDismissed, setTipDismissed] = useState(false);
  const projects = useProjectStore((state) => state.projects);
  const projectOptions = projects.filter((p) => !p.isArchived);
  const projectFilter = projectOptions.some((p) => p.id === storedProject) ? storedProject : ALL_PROJECTS;

  const isSecondaryFilter = !PRIMARY_TASK_FILTERS.some((option) => option.value === filter);
  const activeMenuCount =
    Number(isSecondaryFilter) + Number(sort !== TaskSort.Created) + Number(projectFilter !== ALL_PROJECTS);

  const [query, setQuery] = useState('');
  const { values } = useCustomization(TASKS_CUSTOMIZATION);
  const isBoard = values.todayBoard && filter === TaskFilter.TodayOverdue;
  const projectTasks =
    projectFilter === ALL_PROJECTS ? tasks : tasks.filter((task) => getTaskProjectIds(task).includes(projectFilter));

  const board = isBoard ? todayBoardOf(projectTasks, todayDateString(), 0) : undefined;
  const summary =
    board &&
    t('tasks.today.remaining', { left: board.upcoming.length, total: board.upcoming.length + board.done.length });

  const visibleTasks = useMemo(
    () =>
      sortTasks(
        collapseHabitSeries(
          tasks.filter(
            (task) =>
              matchesFilter(task, filter) &&
              matchesQuery(task, query) &&
              (projectFilter === ALL_PROJECTS ||
                getTaskProjectIds(task).includes(projectFilter)) &&
              // Auto-archive: completed tasks are hidden everywhere except the «Completed» tab.
              !(autoArchiveCompleted && filter !== TaskFilter.Completed && task.isCompleted)
          )
        ),
        sort
      ),
    [tasks, filter, sort, projectFilter, autoArchiveCompleted, query]
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('tasks.title')}</h2>
        <div className="flex items-center gap-2">
          <ModuleSettingsButton onClick={onOpenSettings} />
          <CreateTaskModal />
        </div>
      </div>

      {guidedMode && !tipDismissed && (
        <GuidedTip
          messageKey={TIPS[tipIndex % TIPS.length]}
          onNext={() => setTipIndex((i) => (i + 1) % TIPS.length)}
          onDismiss={() => setTipDismissed(true)}
        />
      )}

      <TasksToolbar
        filter={filter}
        sort={sort}
        projectFilter={projectFilter}
        projects={projectOptions}
        activeCount={activeMenuCount}
        visibleTasks={visibleTasks}
        summary={summary}
        query={query}
        onQueryChange={setQuery}
        onFilterChange={setFilter}
        onSortChange={setSort}
        onProjectChange={setProjectFilter}
      />

      {/* Time Budgeting: today's load per free block of the day. */}
      <SleepDayHint />
      {!isBoard && <DayCapacity />}

      {isBoard ? (
        <TodayBoard tasks={projectTasks.filter((task) => matchesQuery(task, query))} />
      ) : visibleTasks.length === 0 ? (
        <p className="text-magy-muted">
          {query.trim()
            ? t('tasks.search.empty')
            : filter === TaskFilter.Archived
              ? t('tasks.emptyArchive')
              : t('tasks.empty')}
        </p>
      ) : values.todayBoard ? (
        <TaskListBoard tasks={visibleTasks} filter={filter} sort={sort} isSearching={!!query.trim()} />
      ) : (
        <Masonry>
          {visibleTasks.map((task) => (
            <TaskListCard key={task.id} task={task} />
          ))}
        </Masonry>
      )}
    </div>
  );
};

// #endregion
