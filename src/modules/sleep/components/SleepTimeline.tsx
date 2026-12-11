import type { SleepNorm, SleepSegmentDraft } from '../types';
import { TIMELINE_TICK_CLOCKS } from '../types';
import { timelinePosition, timelineSpan } from '../utils';

interface SleepTimelineProps {
  segments: SleepSegmentDraft[];
  norm: SleepNorm;
}

const percent = (share: number) => `${share * 100}%`;

export const SleepTimeline: React.FC<SleepTimelineProps> = ({ segments, norm }) => {
  const normSpan = timelineSpan(norm);

  return (
    <div className="flex flex-col gap-1">
      <div className="relative h-8 overflow-hidden rounded-lg bg-magy-surface-2">
        <div
          className="absolute inset-y-1 rounded-md border border-dashed border-magy-muted/60"
          style={{ left: percent(normSpan.left), width: percent(normSpan.width) }}
        />
        {segments.map((segment) => {
          const span = timelineSpan(segment);
          return (
            <div
              key={`${segment.start}-${segment.end}`}
              className="absolute inset-y-1.5 rounded bg-magy-violet-primary/70"
              style={{ left: percent(span.left), width: percent(span.width) }}
            />
          );
        })}
      </div>
      <div className="relative h-4 text-[0.6875rem] text-magy-muted tabular-nums">
        {TIMELINE_TICK_CLOCKS.map((clock, index) => (
          <span
            key={clock}
            className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
            style={{ left: index === TIMELINE_TICK_CLOCKS.length - 1 ? '100%' : percent(timelinePosition(clock)) }}
          >
            {clock}
          </span>
        ))}
      </div>
    </div>
  );
};
