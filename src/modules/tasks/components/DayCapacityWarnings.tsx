import { useT } from '@/i18n/useI18nStore';
import { formatDuration } from '@/utils/duration';
import type { WorkStretch } from '../types';

interface DayCapacityWarningsProps {
  overlaps: string[];
  stretches: WorkStretch[];
  overload: { planned: number; capacity: number } | null;
  unassigned: number;
}

export const DayCapacityWarnings: React.FC<DayCapacityWarningsProps> = ({ overlaps, stretches, overload, unassigned }) => {
  const t = useT();

  return (
    <>
      {overlaps.length > 0 && (
        <p className="mt-3 text-xs text-magy-error-text font-bold">
          ⚠️ {t('budget.overlap', { pairs: overlaps.slice(0, 3).join('; ') })}
        </p>
      )}
      {stretches.map((stretch) => (
        <p key={stretch.start} className="mt-3 text-xs text-magy-warning-text">
          {t('tasks.hint.longStretch', {
            range: `${stretch.start}–${stretch.end}`,
            time: formatDuration(stretch.minutes),
          })}
        </p>
      ))}
      {overload && (
        <p className="mt-3 text-xs text-magy-warning-text">
          {t('tasks.hint.overloaded', {
            planned: formatDuration(overload.planned),
            capacity: formatDuration(overload.capacity),
          })}
        </p>
      )}
      {unassigned > 0 && (
        <p className="mt-3 text-xs text-magy-muted">
          {t('budget.unassigned', { time: formatDuration(unassigned) })}
        </p>
      )}
    </>
  );
};
