import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/duration';
import { formatShortDateString } from '@/modules/tasks/dateUtils';
import { SLEEP_TONE_BAR_CLASS, SLEEP_TONE_CLASS } from '../types';
import type { SleepWeekRow, SleepWeekSummary as SleepWeekSummaryData } from '../types';
import { formatSignedDuration } from '../format';
import { barShare } from '../utils';

interface SleepWeekSummaryProps {
  rows: SleepWeekRow[];
  summary: SleepWeekSummaryData | null;
  selectedDate: string;
  onSelect: (date: string) => void;
}

export const SleepWeekSummary: React.FC<SleepWeekSummaryProps> = ({
  rows,
  summary,
  selectedDate,
  onSelect,
}) => {
  const t = useT();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm text-magy-muted">{t('sleep.week.average')}</span>
        {summary ? (
          <span className="tabular-nums text-lg text-magy-text">
            {formatDuration(summary.averageActualMinutes)}
            <span className={cn('ml-2 text-sm font-bold', SLEEP_TONE_CLASS[summary.tone])}>
              {formatSignedDuration(summary.averageDeviationMinutes)}
            </span>
          </span>
        ) : (
          <span className="text-sm text-magy-muted">—</span>
        )}
      </div>
      <div className="flex flex-col gap-1">
        {rows.map((row) => (
          <Button
            key={row.date}
            variant="ghost"
            size="sm"
            onClick={() => onSelect(row.date)}
            aria-pressed={row.date === selectedDate}
            className={cn(
              'h-auto w-full flex-col items-stretch gap-1 px-2 py-1.5 text-xs font-normal',
              row.date === selectedDate && 'bg-muted text-magy-lime-text'
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span>{formatShortDateString(row.date)}</span>
              {row.summary ? (
                <span className="tabular-nums">
                  {formatDuration(row.summary.actualMinutes)}
                  <span className={cn('ml-2 font-bold', SLEEP_TONE_CLASS[row.summary.tone])}>
                    {formatSignedDuration(row.summary.deviationMinutes)}
                  </span>
                </span>
              ) : (
                <span className="text-magy-muted">—</span>
              )}
            </span>
            <span className="h-1.5 w-full overflow-hidden rounded-full bg-magy-surface-2">
              {row.summary && (
                <span
                  className={cn('block h-full rounded-full', SLEEP_TONE_BAR_CLASS[row.summary.tone])}
                  style={{ width: `${barShare(row.summary.actualMinutes, row.summary.normMinutes) * 100}%` }}
                />
              )}
            </span>
          </Button>
        ))}
      </div>
    </div>
  );
};
