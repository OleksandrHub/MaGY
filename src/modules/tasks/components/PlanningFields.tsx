import { XIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { TimeInput } from '@/components/TimeInput';
import { Switch } from '@/components/ui/switch';
import type { TaskPlanning, TimeWindow } from '../types';

interface PlanningFieldsProps {
  value: TaskPlanning;
  onChange: (value: TaskPlanning) => void;
}

const MINUTES_PER_HOUR = 60;
const MAX_HOURS_PER_WEEK = 80;
const MAX_TIMES_PER_WEEK = 21;
const NUMBER_CLASS = 'w-20 bg-magy-surface-2 border-magy-border text-magy-text text-sm';
const TIME_CLASS = 'w-20 h-9 text-center bg-magy-surface-2 border-magy-border text-magy-text text-sm';
const EMPTY_WINDOW: TimeWindow = { start: '', end: '' };

const orUndefined = (value: number) => (value > 0 ? value : undefined);

export const WeeklyAmountFields: React.FC<PlanningFieldsProps> = ({ value, onChange }) => {
  const t = useT();

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-xs text-magy-muted">
          {t('planning.hoursPerWeek')}
          <DraftNumberInput
            value={(value.weeklyMinutes ?? 0) / MINUTES_PER_HOUR}
            onChange={(hours) => onChange({ ...value, weeklyMinutes: orUndefined(Math.round(hours * MINUTES_PER_HOUR)) })}
            min={0}
            max={MAX_HOURS_PER_WEEK}
            step={0.5}
            className={NUMBER_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-magy-muted">
          {t('planning.timesPerWeek')}
          <DraftNumberInput
            value={value.timesPerWeek ?? 0}
            onChange={(times) => onChange({ ...value, timesPerWeek: orUndefined(Math.round(times)) })}
            min={0}
            max={MAX_TIMES_PER_WEEK}
            className={NUMBER_CLASS}
          />
        </label>
      </div>
      <span className="max-w-72 text-[0.6875rem] text-magy-muted/80">{t('planning.timesAutoHint')}</span>
    </div>
  );
};

export const PlanningExtras: React.FC<PlanningFieldsProps> = ({ value, onChange }) => {
  const t = useT();
  const window = value.allowedWindow ?? EMPTY_WINDOW;

  const changeWindow = (changes: Partial<TimeWindow>) => {
    const next = { ...window, ...changes };
    onChange({ ...value, allowedWindow: next.start || next.end ? next : undefined });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className="text-xs text-magy-muted">{t('planning.allowedWindow')}</span>
        <div className="flex items-center gap-2">
          <TimeInput value={window.start || undefined} onChange={(start) => changeWindow({ start: start ?? '' })} placeholder="08:00" aria-label={t('planning.windowStart')} className={TIME_CLASS} />
          <span className="text-magy-muted">–</span>
          <TimeInput value={window.end || undefined} onChange={(end) => changeWindow({ end: end ?? '' })} placeholder="19:00" aria-label={t('planning.windowEnd')} className={TIME_CLASS} />
          {value.allowedWindow && (
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange({ ...value, allowedWindow: undefined })} aria-label={t('planning.clearWindow')} className="text-magy-muted">
              <XIcon className="size-4" />
            </Button>
          )}
        </div>
      </div>
      <label className="flex items-center justify-between gap-3 cursor-pointer">
        <span className="flex flex-col">
          <span className="text-sm text-magy-text">{t('planning.isFiller')}</span>
          <span className="text-[0.6875rem] text-magy-muted/80">{t('planning.isFillerHint')}</span>
        </span>
        <Switch checked={!!value.isFiller} onCheckedChange={(checked) => onChange({ ...value, isFiller: checked || undefined })} />
      </label>
      <label className="flex items-center justify-between gap-3 cursor-pointer">
        <span className="flex flex-col">
          <span className="text-sm text-magy-text">{t('planning.usesBuffer')}</span>
          <span className="text-[0.6875rem] text-magy-muted/80">{t('planning.usesBufferHint')}</span>
        </span>
        <Switch checked={!!value.usesBuffer} onCheckedChange={(checked) => onChange({ ...value, usesBuffer: checked || undefined })} />
      </label>
    </div>
  );
};

export const PlanningFields: React.FC<PlanningFieldsProps> = (props) => {
  const t = useT();

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-magy-border p-3">
      <span className="text-xs font-semibold uppercase tracking-wide text-magy-muted">{t('planning.title')}</span>
      <WeeklyAmountFields {...props} />
      <PlanningExtras {...props} />
    </div>
  );
};
