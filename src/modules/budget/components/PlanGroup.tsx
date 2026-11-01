import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FilterDropdown } from '@/components/FilterDropdown';
import { PlusIcon } from 'lucide-react';
import { useBudgetPlanStore } from '../store/useBudgetPlanStore';
import { categoriesFor, categoryEmoji, categoryLabel, moneyUAH } from '../utils';
import { CARD_CLASS, FLUID_GRID_CLASS, MonthPhase, NEW_CATEGORY_OPTION, TransactionKind } from '../types';
import { PlanLineRow } from './PlanLineRow';
import type { PlanGroupProps } from '../types';

// #region Component

export const PlanGroup: React.FC<PlanGroupProps> = ({
  kind,
  month,
  phase,
  rows,
  totals,
  onManageCategories,
}) => {
  const t = useT();
  const setPlanned = useBudgetPlanStore((state) => state.setPlanned);
  const isIncome = kind === TransactionKind.Income;
  const addable = categoriesFor(isIncome).filter(
    (category) => !rows.some((row) => row.category === category && row.isPlanned)
  );

  return (
    <Card className={CARD_CLASS}>
      <CardHeader className="flex-row items-start justify-between gap-2 flex-wrap">
        <div>
          <CardTitle
            className={`text-lg font-heading ${isIncome ? 'text-magy-teal-text' : 'text-magy-lime-text'}`}
          >
            {t(isIncome ? 'finance.plan.incomeTitle' : 'finance.plan.expenseTitle')}
          </CardTitle>
          <p className="mt-1 text-xs text-magy-muted">
            {phase === MonthPhase.Future
              ? t('finance.plan.groupPlanned', { planned: moneyUAH(totals.planned) })
              : t('finance.plan.groupTotals', {
                  actual: moneyUAH(totals.actual),
                  planned: moneyUAH(totals.planned),
                })}
          </p>
        </div>
        <FilterDropdown
          triggerLabel={
            <span className="inline-flex items-center gap-1">
              <PlusIcon className="size-3.5" />
              {t('finance.plan.addLine')}
            </span>
          }
          options={[
            ...addable.map((category) => ({
              value: category as string,
              label: `${categoryEmoji(category)} ${categoryLabel(category, t)}`,
            })),
            { value: NEW_CATEGORY_OPTION, label: t('finance.categories.createOption') },
          ]}
          value=""
          onChange={(category) => {
            if (category === NEW_CATEGORY_OPTION) onManageCategories(kind);
            else if (category) setPlanned(month, category, 0);
          }}
          contentClassName="max-h-64 overflow-y-auto"
        />
      </CardHeader>
      <CardContent className={FLUID_GRID_CLASS}>
        {rows.length === 0 ? (
          <p className="text-sm text-magy-muted">
            {t(isIncome ? 'finance.plan.incomeEmpty' : 'finance.plan.expenseEmpty')}
          </p>
        ) : (
          rows.map((row) => <PlanLineRow key={row.category} row={row} month={month} phase={phase} />)
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
