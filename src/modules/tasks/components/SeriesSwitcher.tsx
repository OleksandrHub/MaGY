import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarPlusIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { ExtendHabitsDialog } from './ExtendHabitsDialog';
import { SeriesDatePicker } from './SeriesDatePicker';
import { formatDateString } from '../dateUtils';
import type { Task } from '../types';

interface SeriesSwitcherProps {
  rows: Task[];
  viewed: Task;
  onPick: (taskId: string) => void;
}

export const SeriesSwitcher: React.FC<SeriesSwitcherProps> = ({ rows, viewed, onPick }) => {
  const t = useT();
  const extendSeries = useTaskStore((state) => state.extendSeries);
  const [extending, setExtending] = useState(false);
  const seriesId = viewed.seriesId as string;
  const index = rows.findIndex((row) => row.id === viewed.id);
  const stopped = rows.some((row) => row.isArchived);

  const handleExtend = (endDate: string) => {
    const added = extendSeries(seriesId, endDate);
    setExtending(false);
    toast[added > 0 ? 'success' : 'info'](
      added > 0 ? t('tasks.habits.extended', { n: added }) : t('tasks.habits.alreadyExtended')
    );
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={index <= 0}
        onClick={() => onPick(rows[index - 1].id)}
        aria-label={t('habit.series.prev')}
        title={t('habit.series.prev')}
        className="text-magy-muted hover:text-magy-lime-text"
      >
        <ChevronLeftIcon className="size-4" />
      </Button>
      <SeriesDatePicker rows={rows} viewed={viewed} onPick={onPick}>
        {viewed.dueDate ? formatDateString(viewed.dueDate) : '—'}
        {' · '}
        {t('habit.series.position', { i: index + 1, n: rows.length })}
        {viewed.skipped ? ' ⏭' : ''}
      </SeriesDatePicker>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={index < 0 || index >= rows.length - 1}
        onClick={() => onPick(rows[index + 1].id)}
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
