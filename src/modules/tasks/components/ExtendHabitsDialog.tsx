import React, { useMemo, useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { defaultHabitHorizon, formatDateString, toDateString, todayDateString } from '../dateUtils';
import type { ExtendHabitsDialogProps } from '../types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';

// #region Component

export const ExtendHabitsDialog: React.FC<ExtendHabitsDialogProps> = ({
  open,
  onOpenChange,
  onConfirm,
  descriptionKey = 'tasks.habits.extendDescription',
}) => {
  const t = useT();
  const [endDate, setEndDate] = useState<Date>(() => defaultHabitHorizon());
  // Stable across renders: a fresh Date here would hand DayPicker a new
  // `disabled` matcher every time and make it re-evaluate every cell.
  const notBefore = useMemo(() => ({ before: new Date() }), []);

  const chosen = toDateString(endDate);
  // Extending into the past can only ever produce nothing.
  const isPast = chosen < todayDateString();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-violet-text">
            {t('tasks.habits.extend')}
          </DialogTitle>
          <DialogDescription className="text-magy-muted text-sm">
            {t(descriptionKey)}
          </DialogDescription>
        </DialogHeader>

        <Calendar
          mode="single"
          selected={endDate}
          defaultMonth={endDate}
          disabled={notBefore}
          onSelect={(date) => date && setEndDate(date)}
          className="bg-magy-surface-2 rounded-md border border-magy-border"
        />

        <p className="text-[11px] text-magy-muted -mt-1">
          {t('tasks.habits.extendUntil', { date: formatDateString(chosen) })}
        </p>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('delete.cancel')}
          </Button>
          <Button
            disabled={isPast}
            onClick={() => onConfirm(chosen)}
            className="bg-magy-violet-primary! text-magy-dark-bg! hover:bg-magy-violet-primary/80! font-bold"
          >
            {t('tasks.habits.extendConfirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
