import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/duration';
import { SLEEP_TONE_CLASS } from '../types';
import type { SleepNightSummary as SleepNightSummaryData } from '../types';
import { formatSignedDuration } from '../format';

interface SleepNightSummaryProps {
  summary: SleepNightSummaryData;
  showAwakenings: boolean;
}

export const SleepNightSummary: React.FC<SleepNightSummaryProps> = ({ summary, showAwakenings }) => {
  const t = useT();

  return (
    <p className="flex flex-wrap items-baseline gap-x-2 text-sm tabular-nums">
      <span className="text-lg font-heading text-magy-text">{formatDuration(summary.actualMinutes)}</span>
      <span className={cn('font-bold', SLEEP_TONE_CLASS[summary.tone])}>
        {formatSignedDuration(summary.deviationMinutes)}
      </span>
      {showAwakenings && summary.awakenings > 0 && (
        <span className="text-magy-muted">· {t('sleep.awakeningsShort', { count: summary.awakenings })}</span>
      )}
    </p>
  );
};
