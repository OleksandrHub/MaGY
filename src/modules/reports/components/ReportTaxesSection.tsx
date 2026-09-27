import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { moneyUAH } from '@/modules/budget/utils';
import { ReceiptIcon } from 'lucide-react';
import { CARD_CLASS, CARD_TITLE_CLASS } from '../types';
import type { ReportTaxesSectionProps } from '../types';

// #region Component

export const ReportTaxesSection: React.FC<ReportTaxesSectionProps> = ({ taxes }) => {
  const t = useT();
  const rows = [
    { key: 'income', label: t('reports.taxes.income'), value: taxes.income, tone: 'text-magy-text' },
    { key: 'tax', label: t('reports.taxes.tax'), value: taxes.tax, tone: 'text-magy-violet-text' },
    { key: 'paid', label: t('reports.taxes.paid'), value: taxes.paid, tone: 'text-magy-lime-text' },
    { key: 'unpaid', label: t('reports.taxes.unpaid'), value: taxes.unpaid, tone: 'text-magy-error-text' },
  ];

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className={CARD_TITLE_CLASS}>
          <ReceiptIcon className="size-4 text-magy-violet-text" />
          {t('reports.taxes.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {taxes.count === 0 ? (
          <p className="text-sm text-magy-muted">{t('reports.taxes.empty')}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 text-xs">
            {rows.map((row) => (
              <div key={row.key} className="min-w-0">
                <p className="text-magy-muted">{row.label}</p>
                <p className={`text-sm font-bold truncate ${row.tone}`}>{moneyUAH(row.value)}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
