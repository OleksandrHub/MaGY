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

const ROW_CLASS = 'flex items-center justify-between gap-2';

export const SleepNightSummary: React.FC<SleepNightSummaryProps> = ({ summary, showAwakenings }) => {
  const t = useT();

  return (
    <div className="flex flex-col gap-1 rounded-lg border border-magy-border bg-magy-surface-2/40 p-3 text-sm">
      <div className={ROW_CLASS}>
        <span className="text-magy-muted">{t('sleep.actual')}</span>
        <span className="tabular-nums text-magy-text">{formatDuration(summary.actualMinutes)}</span>
      </div>
      <div className={ROW_CLASS}>
        <span className="text-magy-muted">{t('sleep.norm')}</span>
        <span className="tabular-nums text-magy-text">{formatDuration(summary.normMinutes)}</span>
      </div>
      <div className={ROW_CLASS}>
        <span className="text-magy-muted">{t('sleep.deviation')}</span>
        <span className={cn('tabular-nums font-bold', SLEEP_TONE_CLASS[summary.tone])}>
          {formatSignedDuration(summary.deviationMinutes)}
        </span>
      </div>
      {showAwakenings && summary.awakenings > 0 && (
        <p className="text-xs text-magy-muted">
          {t('sleep.awakenings', {
            count: summary.awakenings,
            time: formatDuration(summary.awakeMinutes),
          })}
        </p>
      )}
    </div>
  );
};
