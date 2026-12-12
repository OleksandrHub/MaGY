import { useState } from 'react';
import { toast } from 'sonner';
import { useT } from '@/i18n/useI18nStore';
import { formatDuration } from '@/utils/duration';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useSlotStore } from '@/modules/planner/store/useSlotStore';
import { currentWeekDates, nowClock, sessionEndingAt, sessionMinutesOf, weekProgressOf } from '@/modules/planner/weekProgress';
import { TimeInput } from '@/components/TimeInput';
import { DateField } from '@/components/DateField';
import { todayDateString } from '../../dateUtils';
import type { Task } from '../../types';

export const WeeklyProgressBadge: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const slots = useSlotStore((state) => state.slots);
  const logSession = useSlotStore((state) => state.logSession);
  const [open, setOpen] = useState(false);
  const [minutes, setMinutes] = useState(() => sessionMinutesOf(task));
  const [end, setEnd] = useState(nowClock);
  const [date, setDate] = useState(todayDateString);
  const progress = weekProgressOf(task, slots, currentWeekDates());
  const isComplete = progress.targetTimes > 0 && progress.doneTimes >= progress.targetTimes;

  const confirm = () => {
    if (minutes <= 0) return;
    logSession({ taskId: task.id, date, start: sessionEndingAt(end, minutes), minutes });
    setOpen(false);
    toast.success(t('task.session.logged', { time: formatDuration(minutes) }));
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setEnd(nowClock());
          setDate(todayDateString());
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'shrink-0 cursor-pointer rounded-full border px-2 py-0.5 text-xs font-bold tabular-nums transition-colors hover:bg-magy-surface-hover',
            isComplete ? 'border-magy-lime-primary/50 text-magy-lime-text' : 'border-magy-border text-magy-muted'
          )}
          title={t('task.weekProgress', {
            done: formatDuration(progress.doneMinutes),
            target: formatDuration(progress.targetMinutes),
          })}
          aria-label={t('task.session.open')}
        >
          {progress.doneTimes}/{progress.targetTimes}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-64 flex-col gap-3 bg-magy-surface border border-magy-border text-magy-text p-3">
        <div>
          <p className="text-sm font-semibold">{t('task.session.title')}</p>
          <p className="text-xs text-magy-muted">
            {t('task.weekProgress', {
              done: formatDuration(progress.doneMinutes),
              target: formatDuration(progress.targetMinutes),
            })}
          </p>
        </div>
        <DateField
          label={t('task.session.day')}
          value={date}
          placeholder={t('task.session.day')}
          max={todayDateString()}
          onChange={(value) => setDate(value || todayDateString())}
        />
        <label className="flex items-center justify-between gap-2 text-xs text-magy-muted">
          {t('task.session.end')}
          <TimeInput value={end} onChange={(value) => setEnd(value ?? nowClock())} aria-label={t('task.session.end')} className="w-20 text-center bg-magy-surface-2 border-magy-border text-magy-text text-sm" />
        </label>
        <label className="flex items-center justify-between gap-2 text-xs text-magy-muted">
          {t('task.session.minutes')}
          <DraftNumberInput
            value={minutes}
            onChange={setMinutes}
            min={5}
            step={15}
            className="w-20 bg-magy-surface-2 border-magy-border text-magy-text text-sm"
          />
        </label>
        <Button type="button" onClick={confirm} disabled={minutes <= 0}>
          {t('task.session.confirm')}
        </Button>
      </PopoverContent>
    </Popover>
  );
};
