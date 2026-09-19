import { useT } from '@/i18n/useI18nStore';
import { BarChart3Icon } from 'lucide-react';
import { ChartCard } from './ChartCard';
import { BarChart } from '../charts';
import { CHART_COLOR, WEEKDAY_KEYS, WEEKDAY_ORDER } from '../types';
import type { CompletionSectionProps } from '../types';

// #region Component

export const CompletionSection: React.FC<CompletionSectionProps> = ({ byWeekday }) => {
  const t = useT();

  return (
    <ChartCard
      title={t('analytics.completion.title')}
      icon={<BarChart3Icon className="size-4 text-magy-lime-text" />}
    >
      <BarChart
        data={WEEKDAY_ORDER.map((index) => ({
          label: t(`weekday.${WEEKDAY_KEYS[index]}`),
          value: byWeekday[index],
          color: CHART_COLOR.Completion,
        }))}
      />
      <p className="text-xs text-magy-muted mt-3">
        {t('analytics.completion.total', {
          total: byWeekday.reduce((sum, value) => sum + value, 0),
        })}
      </p>
    </ChartCard>
  );
};

// #endregion
