import { useT } from '@/i18n/useI18nStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Trash2Icon } from 'lucide-react';
import { useBudgetPlanStore } from '../store/useBudgetPlanStore';
import { categoryEmoji, categoryLabel, moneyUAH } from '../utils';
import {
  ADJUSTMENT_CATEGORY,
  BALANCE_EPSILON,
  INPUT_CLASS,
  MonthPhase,
  SURFACE_ROW_CLASS,
  TransactionKind,
} from '../types';
import type { PlanLineRowProps, PlanRow } from '../types';

// #region Internal helpers

const POSITIVE_CLASS = 'text-magy-teal-text';

const NEGATIVE_CLASS = 'text-magy-error-text';

const NEUTRAL_CLASS = 'text-magy-muted';

const signedMoney = (amount: number): string =>
  `${amount > 0 ? '+' : '−'}${moneyUAH(Math.abs(amount))}`;

const barClass = (row: PlanRow): string => {
  if (row.kind === TransactionKind.Income) return 'bg-magy-teal-primary';
  return row.actual > row.planned ? 'bg-magy-error' : 'bg-magy-lime-primary';
};

// #endregion

// #region Component

export const PlanLineRow: React.FC<PlanLineRowProps> = ({ row, month, phase }) => {
  const t = useT();
  const setPlanned = useBudgetPlanStore((state) => state.setPlanned);
  const removeLine = useBudgetPlanStore((state) => state.removeLine);

  const isIncome = row.kind === TransactionKind.Income;
  const label = categoryLabel(row.category, t);
  const hasDelta = Math.abs(row.delta) >= BALANCE_EPSILON;
  const isPlannable = row.category !== ADJUSTMENT_CATEGORY;
  const share = row.planned > 0 ? Math.min(row.actual / row.planned, 1) : row.actual > 0 ? 1 : 0;

  const status = (): { text: string; className: string } => {
    if (!hasDelta) return { text: t('finance.plan.onPlan'), className: NEUTRAL_CLASS };
    if (phase === MonthPhase.Current && row.delta > 0 && !isIncome) {
      return {
        text: t('finance.plan.remaining', { amount: moneyUAH(row.delta) }),
        className: NEUTRAL_CLASS,
      };
    }
    if (phase === MonthPhase.Current && row.delta < 0 && isIncome) {
      return {
        text: t('finance.plan.awaited', { amount: moneyUAH(-row.delta) }),
        className: NEUTRAL_CLASS,
      };
    }
    return {
      text: signedMoney(row.delta),
      className: row.delta > 0 ? POSITIVE_CLASS : NEGATIVE_CLASS,
    };
  };
  const { text: statusText, className: statusClass } = status();

  return (
    <div className={SURFACE_ROW_CLASS}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span aria-hidden>{categoryEmoji(row.category)}</span>
          <span className="font-bold text-sm text-magy-text truncate">{label}</span>
          {!row.isPlanned && (
            <Badge className="bg-magy-warning/15! text-magy-warning-text! border border-magy-warning/40 shrink-0">
              {t('finance.plan.unplanned')}
            </Badge>
          )}
        </div>
        {row.isPlanned && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={t('finance.plan.removeLine', { name: label })}
            onClick={() => removeLine(month, row.category)}
            className="text-magy-muted hover:text-magy-error-text shrink-0"
          >
            <Trash2Icon />
          </Button>
        )}
      </div>

      <div className="mt-2 grid grid-cols-[minmax(0,7rem)_1fr_auto] items-end gap-3">
        <div>
          <p className="text-[11px] text-magy-muted mb-1">{t('finance.plan.planned')}</p>
          {isPlannable ? (
            <DraftNumberInput
              value={row.planned}
              min={0}
              step={100}
              aria-label={t('finance.plan.plannedFor', { name: label })}
              onChange={(value) => setPlanned(month, row.category, Math.max(0, value))}
              className={`h-8 text-sm ${INPUT_CLASS}`}
            />
          ) : (
            <p className="h-8 text-sm leading-8 text-magy-muted">—</p>
          )}
        </div>
        {phase !== MonthPhase.Future && (
          <>
            <div className="min-w-0">
              <p className="text-[11px] text-magy-muted mb-1">{t('finance.plan.actual')}</p>
              <p className="h-8 text-sm leading-8 font-bold text-magy-text truncate">
                {moneyUAH(row.actual)}
              </p>
            </div>
            <p className={`h-8 text-sm leading-8 font-bold text-right whitespace-nowrap ${statusClass}`}>
              {statusText}
            </p>
          </>
        )}
      </div>

      {phase !== MonthPhase.Future && (
        <div className="mt-2 h-1.5 rounded-full bg-magy-border overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] ${barClass(row)}`}
            style={{ width: `${share * 100}%` }}
          />
        </div>
      )}
    </div>
  );
};

// #endregion
