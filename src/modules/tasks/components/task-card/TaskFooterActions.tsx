import React, { useState } from 'react';
import { ArrowRightIcon, SkipForwardIcon } from 'lucide-react';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { addDays, todayDateString, toDateString } from '../../dateUtils';
import type { Task } from '../../types';

// #region Constants

const QUICK_POSTPONE_OPTIONS: { labelKey: string; days: number }[] = [
  { labelKey: 'task.postpone.tomorrow', days: 1 },
  { labelKey: 'task.postpone.in3days', days: 3 },
  { labelKey: 'task.postpone.nextWeek', days: 7 },
];

// #endregion

// #region Component

// «Skip» (habits only) and «Postpone» with quick options and a date picker.
export const TaskFooterActions: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const skipTask = useTaskStore((state) => state.skipTask);
  const postponeTask = useTaskStore((state) => state.postponeTask);
  const continueTomorrow = useTaskStore((state) => state.continueTomorrow);
  const [open, setOpen] = useState(false);

  const postponeTo = (date: string | undefined) => {
    postponeTask(task.id, date);
    setOpen(false);
  };

  const canContinueTomorrow =
    task.type === 'ONE_TIME' && !task.isCompleted && !!task.dueDate && task.dueDate <= todayDateString();

  return (
    <div className="mt-2 flex justify-end gap-1 [&_button]:h-7 [&_button]:text-xs">
      {canContinueTomorrow && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => continueTomorrow(task.id)}
          title={t('task.continueTomorrowHint')}
          className="text-magy-muted hover:text-magy-lime-text"
        >
          <ArrowRightIcon className="size-4" />
          {t('task.continueTomorrow')}
        </Button>
      )}
      {task.type === 'HABIT' && !task.isCompleted && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => skipTask(task.id)}
          aria-label={t('task.skip')}
          className="text-magy-muted hover:text-magy-warning-text"
        >
          <SkipForwardIcon className="size-4" />
          {t('task.skip')}
        </Button>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="sm" className="text-magy-muted hover:text-magy-lime-text">
            {t('task.postpone')}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 bg-magy-surface border border-magy-border text-magy-text">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-magy-muted mb-1">{t('task.postponeTo')}</p>
            {QUICK_POSTPONE_OPTIONS.map((option) => (
              <Button
                key={option.labelKey}
                variant="ghost"
                size="sm"
                onClick={() => postponeTo(toDateString(addDays(new Date(), option.days)))}
                className="justify-start w-full text-magy-text hover:text-magy-lime-text hover:bg-magy-surface-hover"
              >
                {t(option.labelKey)}
              </Button>
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => postponeTo(undefined)}
              className="justify-start w-full text-magy-violet-secondary-text hover:text-magy-text hover:bg-magy-surface-hover"
            >
              {t('task.postpone.unscheduled')}
            </Button>
            <div className="my-2 h-px bg-magy-border" />
            <Calendar
              mode="single"
              onSelect={(date) => {
                if (date) postponeTo(toDateString(date));
              }}
            />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};

// #endregion
