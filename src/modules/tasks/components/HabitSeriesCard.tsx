import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CalendarPlusIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { TaskCard } from './TaskCard';
import { ExtendHabitsDialog } from './ExtendHabitsDialog';
import { SeriesDatePicker } from './SeriesDatePicker';
import { formatDateString } from '../dateUtils';
import type { Task } from '../types';

// #region Component

interface HabitSeriesCardProps {
  task: Task;
}

export const HabitSeriesCard: React.FC<HabitSeriesCardProps> = ({ task }) => {
  const t = useT();
  const allTasks = useTaskStore((state) => state.tasks);
  const extendSeries = useTaskStore((state) => state.extendSeries);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [extending, setExtending] = useState(false);
  const seriesId = task.seriesId as string;

  const rows = useMemo(
    () =>
      allTasks
        .filter((row) => row.seriesId === seriesId)
        .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '')),
    [allTasks, seriesId]
  );

  const viewed =
    rows.find((row) => row.id === pickedId) ?? rows.find((row) => row.id === task.id) ?? task;
  const index = rows.findIndex((row) => row.id === viewed.id);
  const stopped = rows.some((row) => row.isArchived);

  const handleExtend = (endDate: string) => {
    const added = extendSeries(seriesId, endDate);
    setExtending(false);
    toast[added > 0 ? 'success' : 'info'](
      added > 0 ? t('tasks.habits.extended', { n: added }) : t('tasks.habits.alreadyExtended')
    );
  };

  const switcher = (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={index <= 0}
        onClick={() => setPickedId(rows[index - 1].id)}
        aria-label={t('habit.series.prev')}
        title={t('habit.series.prev')}
        className="text-magy-muted hover:text-magy-lime-text"
      >
        <ChevronLeftIcon className="size-4" />
      </Button>
      <SeriesDatePicker rows={rows} viewed={viewed} onPick={setPickedId}>
        {viewed.dueDate ? formatDateString(viewed.dueDate) : '—'}
        {' · '}
        {t('habit.series.position', { i: index + 1, n: rows.length })}
        {viewed.skipped ? ' ⏭' : ''}
      </SeriesDatePicker>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={index < 0 || index >= rows.length - 1}
        onClick={() => setPickedId(rows[index + 1].id)}
        aria-label={t('habit.series.next')}
        title={t('habit.series.next')}
        className="text-magy-muted hover:text-magy-lime-text"
      >
        <ChevronRightIcon className="size-4" />
      </Button>
      {!stopped && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setExtending(true)}
          className="text-magy-muted hover:text-magy-lime-text"
          title={t('tasks.habits.extendSeriesDescription')}
        >
          <CalendarPlusIcon className="size-3.5 sm:mr-1" />
          <span className="max-sm:sr-only">{t('tasks.habits.extendSeries')}</span>
        </Button>
      )}
    </>
  );

  return (
    <>
      <TaskCard task={viewed} footer={switcher} />

      {/* Mounted only while open — the calendar chunk is lazy. */}
      {extending && (
        <ExtendHabitsDialog
          open
          onOpenChange={setExtending}
          onConfirm={handleExtend}
          descriptionKey="tasks.habits.extendSeriesDescription"
        />
      )}
    </>
  );
};

// #endregion
