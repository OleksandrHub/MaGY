import { useT } from '@/i18n/useI18nStore';
import { CircleGaugeIcon } from 'lucide-react';
import { formatUAH } from '@/modules/budget/store/useBudgetStore';
import { ChartCard } from './ChartCard';
import { DonutWithLegend } from './Legend';
import type { CategorySectionProps } from '../types';

// #region Component

export const CategorySection: React.FC<CategorySectionProps> = ({ slices }) => {
  const t = useT();
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <ChartCard
      title={t('analytics.finance.categories')}
      icon={<CircleGaugeIcon className="size-4 text-magy-teal-text" />}
    >
      <DonutWithLegend
        slices={slices}
        format={formatUAH}
        center={
          <span className="text-lg font-heading text-magy-text text-center">
            {formatUAH(total)}
          </span>
        }
      />
    </ChartCard>
  );
};

// #endregion
