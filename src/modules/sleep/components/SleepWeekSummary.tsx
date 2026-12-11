import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/duration';
import { formatShortDateString } from '@/modules/tasks/dateUtils';
import { SLEEP_TONE_CLASS } from '../types';
import type { SleepWeekRow, SleepWeekSummary as SleepWeekSummaryData } from '../types';
import { formatSignedDuration } from '../format';

interface SleepWeekSummaryProps {
  rows: SleepWeekRow[];
  summary: SleepWeekSummaryData;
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
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-magy-muted">{t('sleep.week.average')}</span>
        <span className="tabular-nums text-magy-text">
          {formatDuration(summary.averageActualMinutes)}
          <span className={cn('ml-2 font-bold', SLEEP_TONE_CLASS[summary.tone])}>
            {formatSignedDuration(summary.averageDeviationMinutes)}
          </span>
        </span>
      </div>
      <div className="flex flex-col">
        {rows.map((row) => (
          <Button
            key={row.date}
            variant="ghost"
            size="sm"
            onClick={() => onSelect(row.date)}
            aria-pressed={row.date === selectedDate}
            className={cn(
              'h-7 w-full justify-between gap-2 px-2 text-xs font-normal',
              row.date === selectedDate && 'bg-muted text-magy-lime-text'
            )}
          >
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
          </Button>
        ))}
      </div>
    </div>
  );
};
