import { useT } from '@/i18n/useI18nStore';
import { Badge } from '@/components/ui/badge';
import { formatDateString } from '@/modules/tasks/dateUtils';
import { periodMeta, isDueSoon } from '../utils';
import type { GoalBadgesProps } from '../types';

// #region Internal helpers

const deadlineClass = (overdue: boolean, soon: boolean): string => {
  if (overdue) return 'bg-magy-error! text-magy-dark-bg! font-bold';
  if (soon) return 'bg-magy-warning! text-magy-dark-bg! font-bold';
  return 'bg-magy-surface-2 text-magy-muted border border-magy-violet-primary/40';
};

// #endregion

// #region Component

export const GoalBadges: React.FC<GoalBadgesProps> = ({ goal, status, accent }) => {
  const t = useT();
  const meta = periodMeta(goal.period);
  const { deadline, progress } = status;
  const soon = isDueSoon(deadline);

  const deadlineText = () => {
    if (!deadline) return '';
    if (deadline.isOverdue) {
      return t('goals.deadline.overdue', { days: Math.abs(deadline.daysLeft) });
    }
    if (deadline.isToday) return t('goals.deadline.today');
    return t('goals.deadline.left', { days: deadline.daysLeft });
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
        {meta?.emoji} {meta ? t(meta.labelKey) : ''}
      </Badge>

      {deadline && (
        <Badge
          className={deadlineClass(deadline.isOverdue, soon)}
          title={goal.targetDate ? formatDateString(goal.targetDate) : undefined}
        >
          {deadline.isOverdue ? '⚠️ ' : '📅 '}
          {deadlineText()}
        </Badge>
      )}

      <Badge className="bg-magy-surface-2 text-magy-muted border" style={{ borderColor: accent }}>
        {progress.percent}%
      </Badge>
    </div>
  );
};

// #endregion
