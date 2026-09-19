import { useT } from '@/i18n/useI18nStore';
import { formatClock, ringProgress } from '../utils';
import {
  MODE_LABEL_KEY,
  MODE_RING_CLASS,
  PomodoroMode,
  RING_RADIUS,
  RING_SIZE,
  RING_STROKE,
} from '../types';
import type { TimerRingProps } from '../types';

// #region Component

export const TimerRing: React.FC<TimerRingProps> = ({
  mode,
  secondsLeft,
  durationSeconds,
  cycleCount,
  sessionsBeforeLongBreak,
}) => {
  const t = useT();
  const circumference = 2 * Math.PI * RING_RADIUS;
  const progress = ringProgress(secondsLeft, durationSeconds);
  const center = RING_SIZE / 2;

  return (
    <div className="relative" style={{ width: RING_SIZE, height: RING_SIZE }}>
      <svg
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={center}
          cy={center}
          r={RING_RADIUS}
          fill="none"
          strokeWidth={RING_STROKE}
          className="stroke-magy-surface-2"
        />
        <circle
          cx={center}
          cy={center}
          r={RING_RADIUS}
          fill="none"
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          className={MODE_RING_CLASS[mode]}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          style={{ transition: 'stroke-dashoffset 0.9s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          role="timer"
          aria-live="off"
          className={`text-4xl font-heading tabular-nums ${MODE_RING_CLASS[mode]}`}
        >
          {formatClock(secondsLeft)}
        </span>
        <span className="mt-2 text-xs text-magy-muted uppercase tracking-wide">
          {t(MODE_LABEL_KEY[mode])}
        </span>
        {mode === PomodoroMode.Focus && sessionsBeforeLongBreak > 0 && (
          <span className="mt-1 text-xs text-magy-muted">
            {t('pomodoro.cycle', {
              count: (cycleCount % sessionsBeforeLongBreak) + 1,
              total: sessionsBeforeLongBreak,
            })}
          </span>
        )}
      </div>
    </div>
  );
};

// #endregion
