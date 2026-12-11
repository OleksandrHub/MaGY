import { useMemo } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { Button } from '@/components/ui/button';
import { ChevronLeftIcon, ChevronRightIcon, CopyIcon } from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';
import { useBudgetPlanStore } from '../store/useBudgetPlanStore';
import {
  buildPlanReport,
  isSavingsCategory,
  isArchivedCategory,
  isMonthId,
  monthId,
  monthIndex,
  monthPhase,
  shiftMonth,
} from '../utils';
import { MONTH_KEYS, TransactionKind } from '../types';
import type { PlanTabProps } from '../types';
import { PlanGroup } from './PlanGroup';
import { PlanSummary } from './PlanSummary';

// #region Component

export const PlanTab: React.FC<PlanTabProps> = ({ onManageCategories }) => {
  const t = useT();
  const items = useBudgetPlanStore((state) => state.items);
  const copyMissingLines = useBudgetPlanStore((state) => state.copyMissingLines);
  const transactions = useBudgetStore((state) => state.transactions);
  const wallets = useBudgetStore((state) => state.wallets);
  const rates = useBudgetStore((state) => state.rates);

  const [month, setMonth] = usePersistedState('budget.plan.month', () => monthId(), isMonthId);
  const currentMonth = monthId();
  const phase = monthPhase(month, currentMonth);
  const previousMonth = shiftMonth(month, -1);

  const report = useMemo(
    () => buildPlanReport(items, transactions, wallets, rates, month),
    [items, transactions, wallets, rates, month]
  );

  const monthLabel = (id: string) => t(MONTH_KEYS[monthIndex(id)]);
  const planned = new Set(items.filter((item) => item.month === month).map((item) => item.category));
  const canCopy = items.some(
    (item) =>
      item.month === previousMonth && !planned.has(item.category) && !isArchivedCategory(item.category)
  );

  return (
    <div>
      <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('finance.plan.prevMonth')}
            onClick={() => setMonth(previousMonth)}
            className="text-magy-muted hover:text-magy-text"
          >
            <ChevronLeftIcon />
          </Button>
          <p className="min-w-36 text-center font-heading text-lg text-magy-text">
            {monthLabel(month)} {month.slice(0, 4)}
          </p>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('finance.plan.nextMonth')}
            onClick={() => setMonth(shiftMonth(month, 1))}
            className="text-magy-muted hover:text-magy-text"
          >
            <ChevronRightIcon />
          </Button>
          {month !== currentMonth && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMonth(currentMonth)}
              className="ml-1 border-magy-border text-magy-muted hover:text-magy-text"
            >
              {t('finance.plan.thisMonth')}
            </Button>
          )}
        </div>
        {canCopy && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => copyMissingLines(previousMonth, month)}
            className="border-magy-border text-magy-text"
          >
            <CopyIcon className="size-3.5" />
            {t('finance.plan.copyFrom', { month: monthLabel(previousMonth) })}
          </Button>
        )}
      </div>

      <PlanSummary report={report} phase={phase} />

      <div className="flex flex-col gap-4">
        <PlanGroup
          kind={TransactionKind.Expense}
          titleKey="finance.plan.expenseTitle"
          emptyKey="finance.plan.expenseEmpty"
          acceptsCategory={(category) => !isSavingsCategory(category)}
          month={month}
          phase={phase}
          rows={report.expense}
          totals={report.expenseTotals}
          onManageCategories={onManageCategories}
        />
        <PlanGroup
          kind={TransactionKind.Expense}
          titleKey="finance.plan.savingsTitle"
          emptyKey="finance.plan.savingsEmpty"
          acceptsCategory={isSavingsCategory}
          month={month}
          phase={phase}
          rows={report.savings}
          totals={report.savingsTotals}
          onManageCategories={onManageCategories}
        />
        <PlanGroup
          kind={TransactionKind.Income}
          titleKey="finance.plan.incomeTitle"
          emptyKey="finance.plan.incomeEmpty"
          acceptsCategory={() => true}
          month={month}
          phase={phase}
          rows={report.income}
          totals={report.incomeTotals}
          onManageCategories={onManageCategories}
        />
      </div>
    </div>
  );
};

// #endregion
