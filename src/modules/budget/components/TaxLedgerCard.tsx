import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlusIcon } from 'lucide-react';
import { parseDateString } from '@/modules/tasks/dateUtils';
import type { PeriodKind, PeriodReport, TaxPartKind } from '../store/useTaxStore';
import { PeriodEntries } from './PeriodEntries';
import { moneyUAH } from '../utils';
import { CARD_CLASS, MONTH_KEYS, QUARTER_LABELS, SURFACE_ROW_CLASS } from '../types';
import type { TaxLedgerCardProps } from '../types';

// #region Internal helpers

const QUARTERLY = 'QUARTERLY';

const kindLabelKey = (kind: TaxPartKind): string =>
  kind === 'percent'
    ? 'finance.tax.part.percent'
    : kind === 'fixed'
      ? 'finance.tax.part.fixed'
      : 'finance.tax.part.custom';

// #endregion

// #region Component

export const TaxLedgerCard: React.FC<TaxLedgerCardProps> = ({
  reports,
  entries,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  onMarkPaid,
  onReopen,
}) => {
  const t = useT();

  const periodLabel = (report: PeriodReport): string =>
    report.period === QUARTERLY
      ? `${QUARTER_LABELS[report.periodNumber as 1 | 2 | 3 | 4]} ${report.year}`
      : `${t(MONTH_KEYS[(report.periodNumber - 1) % 12])} ${report.year}`;

  const statusBadge = (report: PeriodReport) => {
    if (report.status === 'PAID')
      return (
        <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold">
          {t('finance.tax.paid')}
        </Badge>
      );
    if (report.partiallyPaid)
      return (
        <Badge className="bg-magy-violet-primary! text-magy-dark-bg! font-bold">
          {t('finance.tax.partial')}
        </Badge>
      );
    if (report.status === 'DUE')
      return (
        <Badge className="bg-magy-error! text-magy-dark-bg! font-bold">{t('finance.tax.due')}</Badge>
      );
    return (
      <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
        {t('finance.tax.accumulating')}
      </Badge>
    );
  };

  const entriesOf = (report: PeriodReport) =>
    entries.filter((entry) =>
      report.period === QUARTERLY
        ? entry.period === QUARTERLY &&
          entry.quarter === report.periodNumber &&
          entry.year === report.year
        : entry.period === 'MONTHLY' &&
          entry.year === report.year &&
          parseDateString(String(entry.date).slice(0, 10)).getMonth() === report.periodNumber - 1
    );

  return (
    <Card className={CARD_CLASS}>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-lg font-heading text-magy-violet-text">
          {t('finance.tax.ledgerTitle')}
        </CardTitle>
        <Button
          size="sm"
          onClick={onAddEntry}
          className="bg-magy-violet-primary! text-magy-dark-bg! hover:bg-magy-violet-secondary! font-bold"
        >
          <PlusIcon className="size-4" />
          {t('finance.tax.addEntry')}
        </Button>
      </CardHeader>
      <CardContent className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,26rem),1fr))]">
        {reports.length === 0 && <p className="text-sm text-magy-muted">{t('finance.tax.empty')}</p>}
        {reports.map((report) => (
          <div key={report.key} className={SURFACE_ROW_CLASS}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-heading text-sm text-magy-text">{periodLabel(report)}</span>
                {statusBadge(report)}
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div>
                <p className="text-magy-muted">{t('finance.tax.income')}</p>
                <p className="font-bold text-magy-text">{moneyUAH(report.totalIncome)}</p>
              </div>
              <div>
                <p className="text-magy-muted">{t('finance.tax.taxDue')}</p>
                <p className="font-bold text-magy-error-text">{moneyUAH(report.totalUnpaid)}</p>
                {report.totalTaxDue - report.totalUnpaid > 0 && (
                  <p className="text-[11px] text-magy-teal-text">
                    {t('finance.tax.paidSoFar')}:{' '}
                    {moneyUAH(report.totalTaxDue - report.totalUnpaid)}
                  </p>
                )}
              </div>
            </div>

            {report.kinds.length > 0 && (
              <div className="mt-2 flex flex-col gap-1.5">
                {report.kinds.map((kind: PeriodKind) => (
                  <div
                    key={kind.kind}
                    className="flex items-center justify-between gap-2 rounded-md bg-magy-surface px-2 py-1.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-bold text-magy-text">
                        {t(kindLabelKey(kind.kind))}
                      </span>
                      <span
                        className={`text-xs ${kind.paid ? 'text-magy-teal-text' : 'text-magy-muted'}`}
                      >
                        {moneyUAH(kind.total)}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
                      onClick={() =>
                        kind.paid ? onReopen(report, kind.kind) : onMarkPaid(report, kind.kind)
                      }
                    >
                      {kind.paid ? t('finance.tax.reopen') : `✓ ${t('finance.tax.markPaid')}`}
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <p className="mt-2 text-[11px] text-magy-muted">
              {t('finance.tax.deadline')}: {report.dueDate}
            </p>

            <PeriodEntries
              entries={entriesOf(report)}
              onEdit={onEditEntry}
              onDelete={onDeleteEntry}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

// #endregion
