import { useT } from '@/i18n/useI18nStore';
import { Clock3Icon, ScaleIcon } from 'lucide-react';
import { ChartCard } from './ChartCard';
import { StatPair } from './StatPair';
import { formatMinutes, isOverEstimate, isUnderEstimate } from '../utils';
import type { EstimateSectionProps } from '../types';

// #region Internal helpers

const verdictKey = (pct: number): string => {
  if (isOverEstimate(pct)) return 'analytics.estimate.over';
  if (isUnderEstimate(pct)) return 'analytics.estimate.under';
  return 'analytics.estimate.accurate';
};

// #endregion

// #region Component

export const EstimateSection: React.FC<EstimateSectionProps> = ({ summary }) => {
  const t = useT();

  return (
    <ChartCard
      title={t('analytics.estimate.title')}
      icon={<ScaleIcon className="size-4 text-magy-warning-text" />}
    >
      {summary.tracked.length === 0 ? (
        <p className="text-sm text-magy-muted">{t('analytics.estimate.empty')}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <StatPair
            leftLabel={t('analytics.estimate.planned')}
            leftValue={formatMinutes(summary.estimatedTotal)}
            rightLabel={t('analytics.estimate.actual')}
            rightValue={formatMinutes(summary.actualTotal)}
            icon={<Clock3Icon className="size-5 text-magy-muted shrink-0" />}
          />
          <p className="text-sm text-magy-text">
            {t(verdictKey(summary.deviationPct), { pct: Math.abs(summary.deviationPct) })}
          </p>
        </div>
      )}
    </ChartCard>
  );
};

// #endregion
