import React, { useMemo } from 'react';
import type { Task } from '@/modules/tasks/types';
import { useT } from '@/i18n/useI18nStore';
import { formatDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { WEEKDAY_LABELS } from '@/modules/tasks/habitRule';
import { Button } from '@/components/ui/button';
import { PencilIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TaskTimelineViewProps {
  /** All tasks (the view filters them internally). */
  tasks: Task[];
  /** Currently selected task id (a series selects by its base occurrence id). */
  selectedTaskId: string;
  onSelectTask: (id: string) => void;
  /** Opens the edit modal for one specific occurrence (per-date subtasks). */
  onEdit: (task: Task) => void;
}

type EntryStatus = 'completed' | 'skipped' | 'overdue' | 'upcoming';
/** Task carries its own `status` (ONE_TIME lifecycle) — use a distinct field here. */
type TimelineEntry = Task & { entryStatus: EntryStatus };

/**
 * «By task» calendar mode: pick a task (or a habit series) and see its whole
 * timeline — every occurrence with its own subtasks and status — so you can
 * review what you did yesterday or a week ago and plan ahead.
 */
export const TaskTimelineView: React.FC<TaskTimelineViewProps> = ({
  tasks,
  selectedTaskId,
  onSelectTask,
  onEdit,
}) => {
  const t = useT();
  const today = todayDateString();

  /** Options in the picker: habit series (by base occurrence) + dated/once tasks. */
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

  const entries = useMemo((): TimelineEntry[] => {
    const selected = options.find((o) => o.id === selectedTaskId);
    if (!selected) return [];
    /** A series shows every occurrence; a standalone task shows its single record. */
    const list =
      selected.type === 'HABIT' && selected.seriesId
        ? tasks
            .filter((task) => task.seriesId === selected.seriesId)
            .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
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
  }, [options, selectedTaskId, tasks, today]);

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

  /** Series summary: completed occurrences + best streak. */
  const summary = useMemo(() => {
    const done = entries.filter((e) => e.entryStatus === 'completed').length;
    const streak = Math.max(0, ...entries.map((e) => e.streak ?? 0));
    return { done, total: entries.length, streak };
  }, [entries]);

  return (
    <div className="flex flex-col gap-4">
      <select
        value={selectedTaskId}
        onChange={(e) => onSelectTask(e.target.value)}
        className="w-full sm:w-96 bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
        aria-label={t('calendar.taskView.select')}
      >
        <option value="">{t('calendar.taskView.select')}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.title}
          </option>
        ))}
      </select>

      {selectedTaskId === '' && <p className="text-magy-muted text-sm">{t('calendar.taskView.empty')}</p>}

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

          <div className="flex flex-col gap-2">
            {entries.map((entry) => (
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
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onEdit(entry)}
                    aria-label={t('calendar.taskView.edit')}
                    className="ml-auto text-magy-muted hover:text-magy-lime-text"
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
                      {entry.subtasks.map((st) => (
                        <li key={st.id} className="flex items-center gap-1.5 text-xs">
                          <span
                            className={cn(
                              'size-3.5 rounded-sm border flex items-center justify-center text-[9px] shrink-0',
                              st.isCompleted
                                ? 'bg-magy-teal-primary border-magy-teal-primary text-magy-dark-bg'
                                : 'border-magy-border'
                            )}
                          >
                            {st.isCompleted ? '✓' : ''}
                          </span>
                          <span className={st.isCompleted ? 'line-through text-magy-muted' : 'text-magy-text'}>
                            {t('task.step', { n: st.order })}: {st.title}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
