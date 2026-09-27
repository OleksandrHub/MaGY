import { useT } from '@/i18n/useI18nStore';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { MINUTES_PER_HOUR } from '../types';
import type { SleepInputProps } from '../types';

// #region Constants

const MAX_HOURS = 23;

const MAX_MINUTES = MINUTES_PER_HOUR - 1;

const FIELD_CLASS = 'w-12 h-7 text-center tabular-nums bg-magy-surface-2 border-magy-border';

// #endregion

// #region Internal helpers

const clampPart = (value: number, max: number): number =>
  Math.min(max, Math.max(0, Math.floor(value)));

// #endregion

// #region Component

export const SleepInput: React.FC<SleepInputProps> = ({ minutes, onChange }) => {
  const t = useT();
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-magy-text">{t('analytics.wheel.sleepLabel')}</span>
      <div className="flex items-center gap-1.5 ml-auto">
        <DraftNumberInput
          min={0}
          max={MAX_HOURS}
          value={hours}
          aria-label={t('analytics.wheel.sleepHours')}
          onChange={(value) => onChange(clampPart(value, MAX_HOURS) * MINUTES_PER_HOUR + rest)}
          className={FIELD_CLASS}
        />
        <span className="text-magy-muted">{t('analytics.wheel.sleepHoursSuffix')}</span>
        <DraftNumberInput
          min={0}
          max={MAX_MINUTES}
          value={rest}
          aria-label={t('analytics.wheel.sleepMinutes')}
          onChange={(value) => onChange(hours * MINUTES_PER_HOUR + clampPart(value, MAX_MINUTES))}
          className={FIELD_CLASS}
        />
        <span className="text-magy-muted">{t('analytics.wheel.sleepMinutesSuffix')}</span>
      </div>
    </div>
  );
};

// #endregion
