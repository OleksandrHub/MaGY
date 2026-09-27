import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ReceiptIcon } from 'lucide-react';
import { CARD_CLASS, CARD_TITLE_CLASS } from '../types';
import type { ReportTaxesSectionProps } from '../types';
import { taxRows } from '../format';

// #region Component

export const ReportTaxesSection: React.FC<ReportTaxesSectionProps> = ({ taxes, options }) => {
  const t = useT();
  const rows = taxRows(taxes, options, t);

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
            {rows.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <p className="text-magy-muted">{label}</p>
                <p className="text-sm font-bold truncate text-magy-text">{value}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
