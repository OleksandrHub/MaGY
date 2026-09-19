import { useT } from '@/i18n/useI18nStore';
import { TrendingDownIcon, TrendingUpIcon, ActivityIcon } from 'lucide-react';
import { ChartCard } from './ChartCard';
import { StatPair } from './StatPair';
import type { MomentumSectionProps } from '../types';

// #region Component

export const MomentumSection: React.FC<MomentumSectionProps> = ({ summary }) => {
  const t = useT();
  const rising = summary.deltaPct >= 0;

  return (
    <ChartCard
      title={t('analytics.momentum.title')}
      icon={<ActivityIcon className="size-4 text-magy-teal-text" />}
    >
      {summary.thisWeek === 0 && summary.lastWeek === 0 ? (
        <p className="text-sm text-magy-muted">{t('analytics.momentum.empty')}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <StatPair
            leftLabel={t('analytics.momentum.lastWeek')}
            leftValue={String(summary.lastWeek)}
            rightLabel={t('analytics.momentum.thisWeek')}
            rightValue={String(summary.thisWeek)}
            icon={
              rising ? (
                <TrendingUpIcon className="size-5 text-magy-teal-text shrink-0" />
              ) : (
                <TrendingDownIcon className="size-5 text-magy-error-text shrink-0" />
              )
            }
          />
          <p className="text-sm text-magy-text">
            {summary.lastWeek === 0
              ? t('analytics.momentum.fresh')
              : rising
                ? t('analytics.momentum.up', { pct: summary.deltaPct })
                : t('analytics.momentum.down', { pct: Math.abs(summary.deltaPct) })}
          </p>
          {summary.postponed > 0 && (
            <p className="text-xs text-magy-muted">
              {t('analytics.momentum.postponed', { count: summary.postponed })}
            </p>
          )}
        </div>
      )}
    </ChartCard>
  );
};

// #endregion
