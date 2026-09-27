import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateString } from '@/modules/tasks/dateUtils';
import { CheckCircle2Icon, CircleIcon, TargetIcon } from 'lucide-react';
import { CARD_CLASS, CARD_TITLE_CLASS, ReportColumn } from '../types';
import { isOn } from '../format';
import type { ReportGoalsSectionProps } from '../types';

// #region Component

export const ReportGoalsSection: React.FC<ReportGoalsSectionProps> = ({ goals, options }) => {
  const t = useT();
  const withProgress = isOn(options, ReportColumn.GoalProgress);
  const withDate = isOn(options, ReportColumn.GoalDeadline);
  const withMilestones = isOn(options, ReportColumn.GoalMilestones);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className={CARD_TITLE_CLASS}>
          <TargetIcon className="size-4 text-magy-violet-text" />
          {t('reports.goals.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {goals.length === 0 ? (
          <p className="text-sm text-magy-muted">{t('reports.goals.empty')}</p>
        ) : (
          goals.map((goal) => (
            <div key={goal.id} className="flex flex-col gap-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-magy-text truncate">{goal.title}</span>
                {withProgress && <span className="text-magy-violet-text font-bold shrink-0">{goal.progress}%</span>}
              </div>
              {withProgress && (
                <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
                  <div className="h-full rounded-full bg-magy-violet-primary" style={{ width: `${goal.progress}%` }} />
                </div>
              )}
              {withDate && goal.targetDate && (
                <p className="text-[11px] text-magy-muted">
                  {t('reports.goals.deadline', { date: formatDateString(goal.targetDate) })}
                </p>
              )}
              {withMilestones && [...goal.milestonesDone.map((title) => ({ title, done: true })), ...goal.milestonesDue.map((title) => ({ title, done: false }))].map(
                ({ title, done }) => (
                  <div key={`${done}-${title}`} className="flex items-center gap-1.5 text-xs min-w-0">
                    {done ? (
                      <CheckCircle2Icon className="size-3 text-magy-lime-text shrink-0" />
                    ) : (
                      <CircleIcon className="size-3 text-magy-muted shrink-0" />
                    )}
                    <span className="truncate text-magy-text">{title}</span>
                  </div>
                )
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
