import { useT } from '@/i18n/useI18nStore';
import { GoalPace } from '../types';
import type { GoalProgressBarProps } from '../types';

// #region Internal helpers

const PACE_TEXT_CLASS: Record<GoalPace, string> = {
  [GoalPace.Ahead]: 'text-magy-teal-text',
  [GoalPace.OnTrack]: 'text-magy-muted',
  [GoalPace.Behind]: 'text-magy-warning-text',
  [GoalPace.Unknown]: 'text-magy-muted',
};

const PACE_LABEL_KEY: Record<GoalPace, string> = {
  [GoalPace.Ahead]: 'goals.pace.ahead',
  [GoalPace.OnTrack]: 'goals.pace.onTrack',
  [GoalPace.Behind]: 'goals.pace.behind',
  [GoalPace.Unknown]: '',
};

// #endregion

// #region Component

export const GoalProgressBar: React.FC<GoalProgressBarProps> = ({ status, accent }) => {
  const t = useT();
  const { progress, deadline, pace } = status;
  const showPace = pace !== GoalPace.Unknown;

  return (
    <div className="mt-3">
      <div className="relative h-2 rounded-full bg-magy-surface-2 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${progress.percent}%`, backgroundColor: accent }}
        />
        {deadline && !deadline.isOverdue && (
          <span
            className="absolute top-0 h-full w-px bg-magy-text/40"
            style={{ left: `${deadline.elapsedPercent}%` }}
            aria-hidden="true"
          />
        )}
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-magy-muted">
          {progress.fromMilestones &&
            t('goals.milestone.done', {
              done: progress.doneMilestones,
              total: progress.totalMilestones,
            })}
        </span>
        {showPace && (
          <span className={PACE_TEXT_CLASS[pace]}>{t(PACE_LABEL_KEY[pace])}</span>
        )}
      </div>
    </div>
  );
};

// #endregion
