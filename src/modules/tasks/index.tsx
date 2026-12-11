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
import { FilterDropdown, type FilterOption } from '@/components/FilterDropdown';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { collapseHabitSeries, matchesFilter, sortTasks } from './utils';
import { getTaskProjectIds, TASK_FILTERS, TASK_SORTS, TaskFilter, TaskSort, TIPS } from './types';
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

  const visibleTasks = useMemo(
    () =>
      sortTasks(
        collapseHabitSeries(
          tasks.filter(
            (task) =>
              matchesFilter(task, filter) &&
              (projectFilter === ALL_PROJECTS ||
                getTaskProjectIds(task).includes(projectFilter)) &&
              // Auto-archive: completed tasks are hidden everywhere except the «Completed» tab.
              !(autoArchiveCompleted && filter !== TaskFilter.Completed && task.isCompleted)
          )
        ),
        sort
      ),
    [tasks, filter, sort, projectFilter, autoArchiveCompleted]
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

      <div className="flex flex-wrap gap-1 mb-4 border-b border-magy-border">
        {TASK_FILTERS.map(({ value, labelKey }) => (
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
          triggerLabel={t(
            TASK_SORTS.find((o) => o.value === sort)?.labelKey ?? 'tasks.sort.created'
          )}
          options={TASK_SORTS.map((option) => ({
            value: option.value,
            label: t(option.labelKey),
          }))}
          value={sort}
          onChange={setSort}
        />

        {projectOptions.length > 0 && (
          <>
            <label className="text-xs text-magy-muted">{t('tasks.filter.project')}</label>
            <FilterDropdown
              triggerLabel={
                projectFilter === ALL_PROJECTS
                  ? t('tasks.filter.projectAll')
                  : (projectOptions.find((p) => p.id === projectFilter)?.emoji ?? '') +
                    ' ' +
                    (projectOptions.find((p) => p.id === projectFilter)?.name ?? '')
              }
              options={[
                { value: ALL_PROJECTS, label: t('tasks.filter.projectAll') },
                ...projectOptions.map((project) => ({
                  value: project.id,
                  label: `${project.emoji} ${project.name}`,
                })),
              ] satisfies FilterOption<string>[]}
              value={projectFilter}
              onChange={setProjectFilter}
              triggerClassName="w-[200px] justify-between"
              contentClassName="w-[200px] max-h-64 overflow-y-auto"
            />
          </>
        )}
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
