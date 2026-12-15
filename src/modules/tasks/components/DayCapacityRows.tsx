import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/duration';
import type { PlannedBlock } from '../types';

interface DayCapacityRowsProps {
  rows: PlannedBlock[];
  currentId?: string;
}

export const DayCapacityRows: React.FC<DayCapacityRowsProps> = ({ rows, currentId }) => {
  const t = useT();

  return (
    <div className="mt-3 flex flex-col gap-1.5">
      {rows.map((row) => (
        <div
          key={row.blockId}
          className={cn(
            'flex items-center gap-2 text-xs min-w-0',
            row.isBreak || row.isRest ? 'text-magy-muted italic' : 'text-magy-text',
            row.blockId === currentId && 'text-magy-lime-text'
          )}
        >
          <span className="tabular-nums font-bold shrink-0">
            {row.start}–{row.end}
          </span>
          <span className="flex-1 truncate">
            {row.isBreak ? t('budget.break') : row.title}
            {row.isRest && ` · ${t('schedule.targets.restShort')}`}
          </span>
          <span className="tabular-nums text-magy-muted shrink-0">{formatDuration(row.minutes)}</span>
        </div>
      ))}
    </div>
  );
};
