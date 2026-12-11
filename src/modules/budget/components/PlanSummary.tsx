import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { moneyUAH } from '../utils';
import { BALANCE_EPSILON, CARD_CLASS, MonthPhase } from '../types';
import type { PlanSummaryProps } from '../types';

// #region Internal helpers

const signedMoney = (amount: number): string =>
  Math.abs(amount) < BALANCE_EPSILON
    ? moneyUAH(0)
    : `${amount > 0 ? '+' : '−'}${moneyUAH(Math.abs(amount))}`;

const Stat: React.FC<{ label: string; value: string; valueClass?: string; hint?: string }> = ({
  label,
  value,
  valueClass = 'text-magy-text',
  hint,
}) => (
  <div className="min-w-0">
    <p className="text-xs text-magy-muted truncate">{label}</p>
    <p className={`mt-1 text-lg md:text-xl font-bold truncate ${valueClass}`}>{value}</p>
    {hint && <p className="mt-0.5 text-xs text-magy-muted truncate">{hint}</p>}
  </div>
);

// #endregion

// #region Component

export const PlanSummary: React.FC<PlanSummaryProps> = ({ report, phase }) => {
  const t = useT();
  const isFuture = phase === MonthPhase.Future;
  const factHint = (amount: number) =>
    isFuture ? undefined : t('finance.plan.factHint', { amount: moneyUAH(amount) });
  const deviation = phase === MonthPhase.Past ? report.delta : report.forecastDelta;

  return (
    <Card className={`${CARD_CLASS} mb-4`}>
      <CardContent className="pt-5 grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Stat
          label={t('finance.plan.summaryIncome')}
          value={moneyUAH(report.incomeTotals.planned)}
          hint={factHint(report.incomeTotals.actual)}
        />
        <Stat
          label={t('finance.plan.summaryExpense')}
          value={moneyUAH(report.expenseTotals.planned)}
          hint={factHint(report.expenseTotals.actual)}
        />
        <Stat
          label={t('finance.plan.summarySavings')}
          value={moneyUAH(report.savingsTotals.planned)}
          valueClass="text-magy-teal-text"
          hint={factHint(report.savingsTotals.actual)}
        />
        <Stat
          label={t('finance.plan.summaryFree')}
          value={moneyUAH(report.plannedFree)}
          valueClass={report.plannedFree < 0 ? 'text-magy-error-text' : 'text-magy-lime-text'}
          hint={factHint(report.actualFree)}
        />
        {isFuture ? (
          <Stat
            label={t('finance.plan.summaryDeviation')}
            value="—"
            valueClass="text-magy-muted"
            hint={t('finance.plan.deviationFuture')}
          />
        ) : (
          <Stat
            label={t(
              phase === MonthPhase.Past
                ? 'finance.plan.summaryDeviation'
                : 'finance.plan.summaryForecast'
            )}
            value={signedMoney(deviation)}
            valueClass={
              Math.abs(deviation) < BALANCE_EPSILON
                ? 'text-magy-muted'
                : deviation > 0
                  ? 'text-magy-teal-text'
                  : 'text-magy-error-text'
            }
            hint={
              phase === MonthPhase.Current ? t('finance.plan.forecastHint') : undefined
            }
          />
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
