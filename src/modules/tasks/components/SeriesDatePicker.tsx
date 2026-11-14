import React, { useCallback, useMemo, useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { parseDateString, toDateString } from '../dateUtils';
import type { Task } from '../types';

// #region Component

interface SeriesDatePickerProps {
  rows: Task[];
  viewed: Task;
  onPick: (taskId: string) => void;
  children: React.ReactNode;
}

export const SeriesDatePicker: React.FC<SeriesDatePickerProps> = ({
  rows,
  viewed,
  onPick,
  children,
}) => {
  const t = useT();
  const [open, setOpen] = useState(false);

  const rowByDate = useMemo(
    () => new Map(rows.filter((row) => row.dueDate).map((row) => [row.dueDate as string, row])),
    [rows]
  );
  const completedDates = useMemo(
    () =>
      rows
        .filter((row) => row.isCompleted && row.dueDate)
        .map((row) => parseDateString(row.dueDate as string)),
    [rows]
  );
  const skippedDates = useMemo(
    () =>
      rows
        .filter((row) => row.skipped && row.dueDate)
        .map((row) => parseDateString(row.dueDate as string)),
    [rows]
  );
  const isUnavailable = useCallback(
    (date: Date) => !rowByDate.has(toDateString(date)),
    [rowByDate]
  );
  const selected = viewed.dueDate ? parseDateString(viewed.dueDate) : undefined;

  const handleSelect = (date: Date | undefined) => {
    const row = date ? rowByDate.get(toDateString(date)) : undefined;
    if (!row) return;
    onPick(row.id);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={t('habit.series.pickDate')}
          title={t('habit.series.pickDate')}
          className="min-w-0 shrink text-xs tabular-nums text-magy-muted hover:text-magy-lime-text"
        >
          <span className="truncate">{children}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 bg-magy-surface border border-magy-border text-magy-text">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          disabled={isUnavailable}
          modifiers={{ completed: completedDates, skipped: skippedDates }}
          modifiersClassNames={{ completed: 'font-bold text-magy-lime-text', skipped: 'line-through' }}
          onSelect={handleSelect}
        />
      </PopoverContent>
    </Popover>
  );
};

// #endregion
