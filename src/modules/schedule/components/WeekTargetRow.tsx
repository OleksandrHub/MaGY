import { useState } from 'react';
import { ChevronDownIcon, XIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/duration';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { TimeInput } from '@/components/TimeInput';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { MAX_TIMES_PER_WEEK, MAX_WEEKLY_MINUTES } from '../types';
import { SessionBreaksField } from './SessionBreaksField';
import type { Task } from '@/modules/tasks/types';
import { IMPORTANCE_DOT_CLASS, IMPORTANCE_LABEL_KEY, NO_IMPORTANCE, importanceOf } from '@/modules/tasks/importance';
import { sessionMinutesOf } from '../candidates';
import type { TimeWindow, WeekTarget, WeekTargetChanges } from '../types';

const MINUTES_PER_HOUR = 60;
const NUMBER_CLASS = 'h-7 w-16 bg-magy-surface-2 border-magy-border text-magy-text text-xs text-center';
const EMPTY_WINDOW: TimeWindow = { start: '', end: '' };
const TIME_CLASS = 'h-7 w-16 text-center bg-magy-surface-2 border-magy-border text-magy-text text-xs';

interface WeekTargetRowProps {
  target: WeekTarget;
  title: string;
  plannedMinutes: number;
  task?: Task;
  onChange: (changes: WeekTargetChanges) => void;
  onRemove: () => void;
}

export const WeekTargetRow: React.FC<WeekTargetRowProps> = ({ target, title, task, plannedMinutes, onChange, onRemove }) => {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  const ratio = target.weeklyMinutes > 0 ? Math.min(1, plannedMinutes / target.weeklyMinutes) : 0;
  const window = target.window ?? EMPTY_WINDOW;

  const changeWindow = (changes: Partial<TimeWindow>) => {
    const next = { ...window, ...changes };
    onChange({ window: next.start || next.end ? next : undefined });
  };

  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-transparent p-1 hover:border-magy-border">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-1 text-left text-sm text-magy-text"
        >
          <ChevronDownIcon className={cn('size-3.5 shrink-0 text-magy-muted transition-transform', isOpen && 'rotate-180')} />
          {task && importanceOf(task) !== NO_IMPORTANCE && (
            <span className="flex shrink-0 items-center gap-0.5 text-xs text-magy-muted" title={t(IMPORTANCE_LABEL_KEY[importanceOf(task)])}>
              <span className={cn('size-2 rounded-full', IMPORTANCE_DOT_CLASS[importanceOf(task)])} />
              {importanceOf(task)}
            </span>
          )}
          <span className="truncate">{title}</span>
        </button>
        <DraftNumberInput
          value={target.weeklyMinutes / MINUTES_PER_HOUR}
          onChange={(hours) => onChange({ weeklyMinutes: Math.round(hours * MINUTES_PER_HOUR) })}
          min={0}
          max={MAX_WEEKLY_MINUTES / MINUTES_PER_HOUR}
          step={0.5}
          aria-label={t('schedule.targets.hours')}
          className={NUMBER_CLASS}
        />
        <span className="text-xs text-magy-muted">{t('schedule.targets.hoursShort')}</span>
        <Button variant="ghost" size="icon-xs" onClick={onRemove} aria-label={t('schedule.targets.remove')} className="text-magy-muted hover:text-magy-error-text">
          <XIcon />
        </Button>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-magy-surface-2">
        <div className={cn('h-full rounded-full', ratio >= 1 ? 'bg-magy-lime-primary' : 'bg-magy-violet-primary')} style={{ width: `${ratio * 100}%` }} />
      </div>
      <span className="text-xs tabular-nums text-magy-muted">
        {t('schedule.targets.progress', { planned: formatDuration(plannedMinutes), target: formatDuration(target.weeklyMinutes) })}
        {target.isOptional && ` · ${t('schedule.targets.optionalShort')}`}
        {target.isRest && ` · ${t('schedule.targets.restShort')}`}
      </span>

      {isOpen && (
        <div className="mt-1 flex flex-col gap-3 border-t border-magy-border pt-3">
          <label className="flex items-center justify-between gap-2 text-xs text-magy-muted">
            <span className="flex flex-col">
              <span className="text-sm text-magy-text">{t('schedule.targets.times')}</span>
              <span>{t('schedule.targets.timesHint')}</span>
            </span>
            <DraftNumberInput
              value={target.timesPerWeek ?? 0}
              onChange={(times) => onChange({ timesPerWeek: Math.round(times) })}
              min={0}
              max={MAX_TIMES_PER_WEEK}
              className={NUMBER_CLASS}
            />
          </label>

          <SessionBreaksField
            sessionMinutes={sessionMinutesOf(target)}
            breaks={(target.breaks ?? []).filter((pause) => Number.isFinite(pause.offset))}
            onChange={(breaks) => onChange({ breaks: breaks.length ? breaks : undefined })}
          />

          <div className="flex flex-col gap-1 text-xs text-magy-muted">
            <span className="text-sm text-magy-text">{t('schedule.targets.window')}</span>
            <div className="flex items-center gap-2">
              <TimeInput value={window.start || undefined} onChange={(start) => changeWindow({ start: start ?? '' })} placeholder="08:00" aria-label={t('schedule.targets.windowStart')} className={TIME_CLASS} />
              <span>–</span>
              <TimeInput value={window.end || undefined} onChange={(end) => changeWindow({ end: end ?? '' })} placeholder="19:00" aria-label={t('schedule.targets.windowEnd')} className={TIME_CLASS} />
            </div>
            <span>{t('schedule.targets.windowHint')}</span>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="flex flex-col text-xs text-magy-muted">
              <span className="text-sm text-magy-text">{t('schedule.targets.required')}</span>
              <span>{t('schedule.targets.requiredHint')}</span>
            </span>
            <Switch checked={!target.isOptional} onCheckedChange={(checked) => onChange({ isOptional: !checked || undefined })} />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="flex flex-col text-xs text-magy-muted">
              <span className="text-sm text-magy-text">{t('schedule.targets.rest')}</span>
              <span>{t('schedule.targets.restHint')}</span>
            </span>
            <Switch checked={!!target.isRest} onCheckedChange={(checked) => onChange({ isRest: checked || undefined })} />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="flex flex-col text-xs text-magy-muted">
              <span className="text-sm text-magy-text">{t('schedule.targets.buffer')}</span>
              <span>{t('schedule.targets.bufferHint')}</span>
            </span>
            <Switch checked={!!target.usesBuffer} onCheckedChange={(checked) => onChange({ usesBuffer: checked || undefined })} />
          </label>
        </div>
      )}
    </div>
  );
};
