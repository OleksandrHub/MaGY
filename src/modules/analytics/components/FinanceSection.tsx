import { useT } from '@/i18n/useI18nStore';
import { WalletIcon } from 'lucide-react';
import { formatUAH } from '@/modules/budget/store/useBudgetStore';
import { ChartCard } from './ChartCard';
import { BarChart } from '../charts';
import { CASH_BAR_HEIGHT, CHART_COLOR, STAT_BOX_CLASS } from '../types';
import type { FinanceSectionProps } from '../types';

// #region Component

export const FinanceSection: React.FC<FinanceSectionProps> = ({ summary, dayLabels }) => {
  const t = useT();

  return (
    <ChartCard
      title={t('analytics.finance.title')}
      icon={<WalletIcon className="size-4 text-magy-lime-text" />}
    >
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className={STAT_BOX_CLASS}>
          <p className="text-[0.6875rem] uppercase text-magy-muted">
            {t('analytics.finance.monthIncome')}
          </p>
          <p className="text-lg font-heading text-magy-teal-text">
            {formatUAH(summary.monthIncome)}
          </p>
        </div>
        <div className={STAT_BOX_CLASS}>
          <p className="text-[0.6875rem] uppercase text-magy-muted">
            {t('analytics.finance.monthExpenses')}
          </p>
          <p className="text-lg font-heading text-magy-error-text">
            {formatUAH(summary.monthExpenses)}
          </p>
        </div>
      </div>

      <p className="text-xs text-magy-muted mb-2">{t('analytics.finance.cashflow')}</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-[0.6875rem] text-magy-muted mb-1">{t('analytics.finance.income')}</p>
          <BarChart
            height={CASH_BAR_HEIGHT}
            data={summary.cashByDay.map((day, index) => ({
              label: dayLabels[index] ?? '',
              value: day.income,
              color: CHART_COLOR.Income,
            }))}
          />
        </div>
        <div>
          <p className="text-[0.6875rem] text-magy-muted mb-1">{t('analytics.finance.expenses')}</p>
          <BarChart
            height={CASH_BAR_HEIGHT}
            data={summary.cashByDay.map((day, index) => ({
              label: dayLabels[index] ?? '',
              value: day.expenses,
              color: CHART_COLOR.Expenses,
            }))}
          />
        </div>
      </div>
    </ChartCard>
  );
};

// #endregion
