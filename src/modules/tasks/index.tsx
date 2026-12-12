import React, { useMemo, useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf, isString } from '@/utils/uiState';
import { TaskListCard } from './components/TaskListCard';
import { CreateTaskModal } from './components/CreateTaskModal';
import { CustomizationPopover } from '@/components/customization/CustomizationPopover';
import { TASKS_CUSTOMIZATION } from './customization';
import { DayCapacity } from './components/DayCapacity';
import { SleepDayHint } from '@/modules/sleep/components/SleepDayHint';
import { TaskListActions } from './components/TaskListActions';
import { TaskFilterMenu } from './components/TaskFilterMenu';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { collapseHabitSeries, matchesFilter, sortTasks } from './utils';
import { useSlotStore } from '@/modules/planner/store/useSlotStore';
import { todayDateString } from './dateUtils';
import { getTaskProjectIds, PRIMARY_TASK_FILTERS, TASK_FILTERS, TaskFilter, TaskSort, TIPS } from './types';
import { ALL_PROJECTS } from './types';
import { cn } from '@/lib/utils';

// #region Component

export const TasksModule: React.FC = () => {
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

  const slots = useSlotStore((state) => state.slots);
  const scheduledToday = useMemo(() => {
    const today = todayDateString();
    return new Set(slots.filter((slot) => slot.date === today).map((slot) => slot.taskId));
  }, [slots]);

  const visibleTasks = useMemo(
    () =>
      sortTasks(
        collapseHabitSeries(
          tasks.filter(
            (task) =>
              matchesFilter(task, filter, scheduledToday) &&
              (projectFilter === ALL_PROJECTS ||
                getTaskProjectIds(task).includes(projectFilter)) &&
              // Auto-archive: completed tasks are hidden everywhere except the «Completed» tab.
              !(autoArchiveCompleted && filter !== TaskFilter.Completed && task.isCompleted)
          )
        ),
        sort
      ),
    [tasks, filter, sort, projectFilter, autoArchiveCompleted, scheduledToday]
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('tasks.title')}</h2>
        <div className="flex items-center gap-2">
          <CustomizationPopover schema={TASKS_CUSTOMIZATION} />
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

      {/* Time Budgeting: today's load per free block of the day. */}
      <SleepDayHint />
      <DayCapacity />

      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 border-b border-magy-border">
        <div className="flex flex-wrap gap-1">
          {PRIMARY_TASK_FILTERS.map(({ value, labelKey }) => (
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
          {isSecondaryFilter && (
            <span className="px-3 py-2 text-sm font-bold text-magy-lime-text border-b-2 border-magy-lime-primary -mb-px">
              {t(TASK_FILTERS.find((option) => option.value === filter)?.labelKey ?? '')}
            </span>
          )}
        </div>
        <TaskFilterMenu
          filter={filter}
          sort={sort}
          projectFilter={projectFilter}
          projects={projectOptions}
          activeCount={activeMenuCount}
          onFilterChange={setFilter}
          onSortChange={setSort}
          onProjectChange={setProjectFilter}
        />
      </div>

      <TaskListActions filter={filter} visibleTasks={visibleTasks} />

      {visibleTasks.length === 0 ? (
        <p className="text-magy-muted">
          {filter === TaskFilter.Archived ? t('tasks.emptyArchive') : t('tasks.empty')}
        </p>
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
