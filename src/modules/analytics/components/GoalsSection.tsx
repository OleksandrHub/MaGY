import { useT } from '@/i18n/useI18nStore';
import { TargetIcon } from 'lucide-react';
import { ChartCard } from './ChartCard';
import { ProgressBar } from '../charts';
import { CHART_COLOR } from '../types';
import type { GoalsSectionProps } from '../types';

// #region Component

export const GoalsSection: React.FC<GoalsSectionProps> = ({ rows }) => {
  const t = useT();

  return (
    <ChartCard
      title={t('analytics.goals.title')}
      icon={<TargetIcon className="size-4 text-magy-lime-text" />}
    >
      {rows.length === 0 ? (
        <p className="text-sm text-magy-muted">{t('analytics.goals.empty')}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map(({ goal, progress }) => (
            <div key={goal.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-magy-text truncate">{goal.title}</span>
                <span className="text-magy-muted shrink-0">{progress}%</span>
              </div>
              <ProgressBar value={progress} color={CHART_COLOR.Goal} />
            </div>
          ))}
        </div>
      )}
    </ChartCard>
  );
};

// #endregion
