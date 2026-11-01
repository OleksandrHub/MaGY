import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { categoryEmoji, categoryLabel, moneyUAH } from '@/modules/budget/utils';
import { WalletIcon } from 'lucide-react';
import { CARD_CLASS, CARD_TITLE_CLASS, ReportColumn } from '../types';
import type { ReportBudgetSectionProps } from '../types';
import { budgetRows, isOn } from '../format';

// #region Component

export const ReportBudgetSection: React.FC<ReportBudgetSectionProps> = ({ budget, options }) => {
  const t = useT();
  const totals = budgetRows(budget, options, t);
  const withCategories = isOn(options, ReportColumn.BudgetCategories) && budget.byCategory.length > 0;

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className={CARD_TITLE_CLASS}>
          <WalletIcon className="size-4 text-magy-lime-text" />
          {t('reports.budget.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {budget.count === 0 ? (
          <p className="text-sm text-magy-muted">{t('reports.budget.empty')}</p>
        ) : (
          <>
            {totals.length > 0 && (
              <div className="grid grid-cols-3 gap-2 text-xs">
                {totals.map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <p className="text-magy-muted">{label}</p>
                    <p className="text-sm font-bold text-magy-text truncate">{value}</p>
                  </div>
                ))}
              </div>
            )}
            {withCategories && (
              <div className="flex flex-col gap-1.5">
                <h4 className="text-xs font-bold text-magy-muted uppercase tracking-wide">
                  {t('reports.budget.categories')}
                </h4>
                {budget.byCategory.map(({ category, total }) => (
                  <div key={category} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-magy-text truncate">
                      {categoryEmoji(category)} {categoryLabel(category, t)}
                    </span>
                    <span className="text-magy-muted shrink-0">{moneyUAH(total)}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
