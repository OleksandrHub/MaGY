import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/duration';
import type { PlanFact } from '../types';
import { deltaOf } from '../weekPlanFact';

interface PlanFactRowProps {
  label: string;
  entry: PlanFact;
  scaleMinutes: number;
  extra?: string;
  targetMinutes?: number;
  targetLabel?: string;
}

const MINUS_SIGN = '−';

const formatDelta = (minutes: number): string =>
  minutes === 0 ? '' : `${minutes > 0 ? '+' : MINUS_SIGN}${formatDuration(Math.abs(minutes))}`;

const share = (minutes: number, scale: number) => `${scale > 0 ? Math.min(100, (minutes / scale) * 100) : 0}%`;

export const PlanFactRow: React.FC<PlanFactRowProps> = ({ label, entry, scaleMinutes, extra, targetMinutes = 0, targetLabel }) => {
  const delta = deltaOf(entry);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="truncate text-magy-text">{label}</span>
        <span className="shrink-0 tabular-nums text-magy-muted">
          {formatDuration(entry.actualMinutes)} / {formatDuration(entry.plannedMinutes)}
          {delta !== 0 && (
            <span className={cn('ml-2 font-bold', delta > 0 ? 'text-magy-warning-text' : 'text-magy-error-text')}>
              {formatDelta(delta)}
            </span>
          )}
          {targetLabel && <span className="ml-2">{targetLabel}</span>}
          {extra && <span className="ml-2">{extra}</span>}
        </span>
      </div>
      <div className="relative h-2 rounded-full bg-magy-surface-2">
        <div
          className="absolute inset-y-0 left-0 rounded-full border border-magy-muted/50"
          style={{ width: share(entry.plannedMinutes, scaleMinutes) }}
        />
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-magy-violet-primary/70"
          style={{ width: share(entry.actualMinutes, scaleMinutes) }}
        />
        {targetMinutes > 0 && (
          <div
            className="absolute -inset-y-0.5 w-0.5 rounded bg-magy-lime-primary"
            style={{ left: share(targetMinutes, scaleMinutes) }}
          />
        )}
      </div>
    </div>
  );
};
