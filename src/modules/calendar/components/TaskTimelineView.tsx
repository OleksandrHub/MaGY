import React, { useMemo, useState } from 'react';
import type { Task } from '@/modules/tasks/types';
import { getTaskProjectIds } from '@/modules/tasks/types';
import type { Project } from '@/types';
import { useT } from '@/i18n/useI18nStore';
import { formatDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { WEEKDAY_LABELS } from '@/modules/tasks/habitRule';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Pagination } from '@/components/ui/pagination';
import {
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  CheckIcon,
  PencilIcon,
  RotateCcwIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { TaskPickerRow } from '@/components/TaskPickerRow';
import type { BindableTask } from '@/types/taskPicker';
import { dueKindOf } from '@/utils/taskPicker';
import { matchesQueryFields } from '@/utils/search';
import { paginate } from '@/utils/paginate';
import { TimelineSortDirection } from '../types';

// #region Types

interface TaskTimelineViewProps {
  // All tasks (the view filters them internally).
  tasks: Task[];
  projectsById: Map<string, Project>;
  // Currently selected task id (a series selects by its base occurrence id).
  selectedTaskId: string;
  onSelectTask: (id: string) => void;
  // Opens the edit modal for one specific occurrence (per-date subtasks).
  onEdit: (task: Task) => void;
  // Marks one subtask of a specific occurrence done/undone.
  onToggleSubtask: (taskId: string, subtaskId: string, completedOn?: string) => void;
  // Marks a whole occurrence done/undone.
  onToggleTask: (taskId: string, completedOn?: string) => void;
}

type EntryStatus = 'completed' | 'skipped' | 'overdue' | 'upcoming';
// Task carries its own `status` (ONE_TIME lifecycle) — use a distinct field here.
type TimelineEntry = Task & { entryStatus: EntryStatus };

// #endregion

// #region Component

// «By task» calendar mode: pick a task (or a habit series) and see its whole
// timeline — every occurrence with its own subtasks and status — so you can
// review what you did yesterday or a week ago and plan ahead.
export const TaskTimelineView: React.FC<TaskTimelineViewProps> = ({
  tasks,
  projectsById,
  selectedTaskId,
  onSelectTask,
  onEdit,
  onToggleSubtask,
  onToggleTask,
}) => {
  const t = useT();
  const today = todayDateString();

  // Options in the picker: habit series (by base occurrence) + dated/once tasks.
  const options = useMemo(() => {
    const series = new Map<string, Task>();
    for (const task of tasks) {
      if (task.type === 'HABIT' && task.seriesId && !series.has(task.seriesId)) {
        series.set(task.seriesId, task);
      }
    }
    const standalone = tasks.filter(
      (task) => !(task.type === 'HABIT' && task.seriesId) && (task.dueDate || task.completedAt || task.skippedAt)
    );
    return [...series.values(), ...standalone].sort((a, b) => a.title.localeCompare(b.title));
  }, [tasks]);

  // Same rows as the pomodoro picker (search + project + due badge), over the
  // timeline option set — see docs/dev/pomodoro-task-picker.md.
  const pickerEntries = useMemo<BindableTask[]>(() => {
    const seriesCounts = new Map<string, number>();
    for (const task of tasks) {
      if (task.seriesId) seriesCounts.set(task.seriesId, (seriesCounts.get(task.seriesId) ?? 0) + 1);
    }
    return options.map((option) => {
      const project = projectsById.get(getTaskProjectIds(option)[0] ?? '');
      return {
        task: option,
        dueKind: dueKindOf(option, today),
        occurrenceCount:
          option.type === 'HABIT' && option.seriesId ? (seriesCounts.get(option.seriesId) ?? 1) : 1,
        projectName: project?.name,
        projectEmoji: project?.emoji,
        projectColor: project?.color,
      };
    });
  }, [options, projectsById, tasks, today]);

  const [query, setQuery] = useState('');
  const [sortDirection, setSortDirection] = useState<TimelineSortDirection>(
    TimelineSortDirection.Newest
  );
  const [entryPage, setEntryPage] = useState(1);
  const [entryPageSize, setEntryPageSize] = useState(5);
  const [prevSelectedId, setPrevSelectedId] = useState(selectedTaskId);
  if (selectedTaskId !== prevSelectedId) {
    setPrevSelectedId(selectedTaskId);
    setEntryPage(1);
  }

  // Search over the picker options (alphabetical, as before).
  const filtered = useMemo(
    () =>
      pickerEntries.filter((entry) =>
        matchesQueryFields(entry, query, (item) => [item.task.title, item.projectName])
      ),
    [pickerEntries, query]
  );

  const selected = pickerEntries.find((entry) => entry.task.id === selectedTaskId);
  const newestFirst = sortDirection === TimelineSortDirection.Newest;

  const entries = useMemo((): TimelineEntry[] => {
    const selected = options.find((o) => o.id === selectedTaskId);
    if (!selected) return [];
    // A series shows every occurrence; a standalone task shows its single record.
    // Order follows the newest/oldest toggle above the list.
    const order = sortDirection === TimelineSortDirection.Newest ? -1 : 1;
    const list =
      selected.type === 'HABIT' && selected.seriesId
        ? tasks
            .filter((task) => task.seriesId === selected.seriesId)
            .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') * order)
        : [selected];
    return list.map((task) => {
      const entryStatus: EntryStatus = task.isCompleted
        ? 'completed'
        : task.skipped
          ? 'skipped'
          : task.dueDate && task.dueDate < today
            ? 'overdue'
            : 'upcoming';
      return { ...task, entryStatus };
    });
  }, [options, selectedTaskId, sortDirection, tasks, today]);

  // Past dates are back-dated to their own day so a retrospective fill-in is not «late».
  const completedOnFor = (entry: Task): string | undefined =>
    entry.dueDate && entry.dueDate < today ? entry.dueDate : undefined;

  const weekdayLabel = (date: string) => {
    const weekday = (new Date(`${date}T00:00:00`).getDay() + 6) % 7 + 1; // Monday-first
    const label = WEEKDAY_LABELS.find((w) => w.value === weekday);
    return label ? t(label.shortKey) : '';
  };

  const STATUS_BADGE: Record<EntryStatus, string> = {
    completed: 'bg-magy-lime-primary! text-magy-dark-bg!',
    skipped: 'bg-magy-surface-2 text-magy-muted border border-magy-border',
    overdue: 'bg-magy-error! text-magy-dark-bg!',
    upcoming: 'bg-magy-teal-primary! text-magy-dark-bg!',
  };

  const statusLabel = (status: EntryStatus): string => {
    switch (status) {
      case 'completed':
        return t('calendar.taskView.status.completed');
      case 'skipped':
        return t('calendar.taskView.status.skipped');
      case 'overdue':
        return t('calendar.taskView.status.overdue');
      default:
        return t('calendar.taskView.status.upcoming');
    }
  };

  // Series summary: completed occurrences + best streak.
  const summary = useMemo(() => {
    const done = entries.filter((e) => e.entryStatus === 'completed').length;
    const streak = Math.max(0, ...entries.map((e) => e.streak ?? 0));
    return { done, total: entries.length, streak };
  }, [entries]);

  const visibleEntries = paginate(entries, entryPage, entryPageSize);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        {selected && (
          <div className="flex items-center gap-2 rounded-md border border-magy-lime-primary/50 bg-magy-surface-2 px-3 py-2">
            <span className="flex-1 min-w-0 truncate text-sm text-magy-text">
              {selected.task.title}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onSelectTask('')}
              aria-label={t('calendar.taskView.clear')}
              title={t('calendar.taskView.clear')}
              className="shrink-0 text-magy-muted hover:text-magy-text"
            >
              <XIcon className="size-4" />
            </Button>
          </div>
        )}

        <div className="relative">
          <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-magy-muted pointer-events-none" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('calendar.taskView.searchPlaceholder')}
            aria-label={t('calendar.taskView.searchPlaceholder')}
            className="pl-8 bg-magy-surface-2 border-magy-border text-magy-text"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-magy-muted">
            {t(query ? 'calendar.taskView.noMatch' : 'calendar.taskView.none')}
          </p>
        ) : (
          <div className="flex flex-col gap-1.5 max-h-72 overflow-y-auto pr-1">
            {filtered.map((entry) => (
              <TaskPickerRow
                key={entry.task.id}
                entry={entry}
                selected={entry.task.id === selectedTaskId}
                onSelect={onSelectTask}
              />
            ))}
          </div>
        )}
      </div>

      {selectedTaskId !== '' && entries.length === 0 && (
        <p className="text-magy-muted text-sm">{t('calendar.taskView.noTasks')}</p>
      )}

      {entries.length > 0 && (
        <>
          {entries.some((e) => e.type === 'HABIT') && (
            <p className="text-xs text-magy-muted">
              {t('calendar.taskView.seriesSummary', {
                done: summary.done,
                total: summary.total,
                streak: summary.streak,
              })}
            </p>
          )}

          <div className="flex items-center justify-end">
            <Button
              variant="outline"
              onClick={() => {
                setSortDirection(
                  newestFirst ? TimelineSortDirection.Oldest : TimelineSortDirection.Newest
                );
                setEntryPage(1);
              }}
              title={t(newestFirst ? 'calendar.taskView.sortOldest' : 'calendar.taskView.sortNewest')}
              aria-label={t(newestFirst ? 'calendar.taskView.sortOldest' : 'calendar.taskView.sortNewest')}
              className="shrink-0 border-magy-border text-magy-text hover:bg-magy-surface-hover"
            >
              {newestFirst ? (
                <ArrowDownWideNarrowIcon className="size-4" />
              ) : (
                <ArrowUpNarrowWideIcon className="size-4" />
              )}
              <span className="hidden sm:inline">
                {t(newestFirst ? 'calendar.taskView.sortNewest' : 'calendar.taskView.sortOldest')}
              </span>
            </Button>
          </div>

          <div className="flex flex-col gap-2">
            {visibleEntries.items.map((entry) => (
              <div
                key={entry.id}
                className={cn(
                  'rounded-lg border bg-magy-surface p-3 flex flex-col gap-2',
                  entry.entryStatus === 'skipped' ? 'opacity-70 border-magy-border' : 'border-magy-border'
                )}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-magy-text">
                    {entry.dueDate ? formatDateString(entry.dueDate) : t('task.postpone.unscheduled')}
                  </span>
                  {entry.dueDate && (
                    <span className="text-[11px] text-magy-muted">{weekdayLabel(entry.dueDate)}</span>
                  )}
                  <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full', STATUS_BADGE[entry.entryStatus])}>
                    {entry.entryStatus === 'completed' && entry.completedAt
                      ? t('calendar.taskView.completedOn', { date: formatDateString(entry.completedAt) })
                      : statusLabel(entry.entryStatus)}
                  </span>
                  {entry.scheduledTime && (
                    <span className="text-[11px] text-magy-muted">⏰ {entry.scheduledTime}</span>
                  )}
                  {entry.type !== 'EVENT_TRIGGERED' && entry.entryStatus !== 'skipped' && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => onToggleTask(entry.id, completedOnFor(entry))}
                      aria-label={t(entry.isCompleted ? 'calendar.taskView.reopen' : 'calendar.taskView.complete')}
                      title={t(entry.isCompleted ? 'calendar.taskView.reopen' : 'calendar.taskView.complete')}
                      className="ml-auto text-magy-muted hover:text-magy-lime-text"
                    >
                      {entry.isCompleted ? <RotateCcwIcon className="size-3.5" /> : <CheckIcon className="size-3.5" />}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onEdit(entry)}
                    aria-label={t('calendar.taskView.edit')}
                    className={cn(
                      'text-magy-muted hover:text-magy-lime-text',
                      (entry.type === 'EVENT_TRIGGERED' || entry.entryStatus === 'skipped') && 'ml-auto'
                    )}
                  >
                    <PencilIcon className="size-3.5" />
                  </Button>
                </div>

                <div>
                  <p className="text-[11px] text-magy-muted mb-1">{t('calendar.taskView.subtasks')}</p>
                  {entry.subtasks.length === 0 ? (
                    <p className="text-[11px] text-magy-muted/70">{t('calendar.taskView.noSubtasks')}</p>
                  ) : (
                    <ul className="flex flex-col gap-1">
                      {entry.subtasks.map((st, index) => {
                        const isLocked = index > 0 && !entry.subtasks[index - 1].isCompleted && !st.isCompleted;
                        return (
                          <li key={st.id}>
                            <label
                              className={cn(
                                'flex items-center gap-1.5 text-xs rounded-md px-1 -mx-1 py-0.5',
                                isLocked ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-magy-surface-hover/40'
                              )}
                            >
                              <Checkbox
                                checked={st.isCompleted}
                                disabled={isLocked}
                                onCheckedChange={() =>
                                  onToggleSubtask(entry.id, st.id, completedOnFor(entry))
                                }
                                className="size-3.5 border-magy-teal-primary! data-[state=checked]:bg-magy-teal-primary!"
                              />
                              <span
                                className={
                                  st.isCompleted
                                    ? 'line-through text-magy-muted'
                                    : isLocked
                                      ? 'text-magy-muted'
                                      : 'text-magy-text'
                                }
                              >
                                {t('task.step', { n: st.order })}: {st.title} {isLocked && t('task.locked')}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>

          {entries.length > entryPageSize && (
            <Pagination
              total={entries.length}
              page={visibleEntries.page}
              pageSize={entryPageSize}
              onPageChange={setEntryPage}
              onPageSizeChange={(size) => {
                setEntryPageSize(size);
                setEntryPage(1);
              }}
            />
          )}
        </>
      )}
    </div>
  );
};

// #endregion
