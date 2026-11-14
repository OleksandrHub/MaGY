import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { WalletIcon, PiggyBankIcon, FlameIcon, SnowflakeIcon } from 'lucide-react';
import { moneyUAH } from '../utils';
import { CARD_CLASS } from '../types';
import type { TotalsRowProps } from '../types';

// #region Internal helpers

const Stat: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  valueClass: string;
  hint?: string;
}> = ({ icon, label, value, valueClass, hint }) => (
  <div className="min-w-0">
    <div className="flex items-center gap-1.5 text-magy-muted text-xs">
      {icon}
      <span className="truncate">{label}</span>
    </div>
    <p className={`mt-1 text-lg font-bold truncate ${valueClass}`}>{value}</p>
    {hint && <p className="text-xs text-magy-muted truncate">{hint}</p>}
  </div>
);

// #endregion

// #region Component

export const TotalsRow: React.FC<TotalsRowProps> = ({
  total,
  hot,
  cold,
  available,
  taxReserve,
  reserveFromCold,
}) => {
  const t = useT();
  const reserveHint =
    taxReserve > 0 ? t('finance.totals.reserved', { amount: moneyUAH(taxReserve) }) : undefined;
  const hotShare = total > 0 ? Math.max(0, Math.min(hot / total, 1)) * 100 : 0;

  return (
    <Card className={`${CARD_CLASS} mb-6`}>
      <CardContent className="pt-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,3fr)] md:items-center">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-magy-muted text-xs">
              <PiggyBankIcon className="size-4 text-magy-violet-primary" />
              <span className="truncate">{t('finance.totals.available')}</span>
            </div>
            <p className="mt-1 text-3xl font-bold text-magy-violet-text truncate">
              {moneyUAH(available)}
            </p>
            {!reserveFromCold && reserveHint && (
              <p className="mt-0.5 text-xs text-magy-muted truncate">{reserveHint}</p>
            )}
          </div>
          <div className="min-w-0">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Stat
                icon={<WalletIcon className="size-4 text-magy-lime-primary" />}
                label={t('finance.totals.total')}
                value={moneyUAH(total)}
                valueClass="text-magy-lime-text"
              />
              <Stat
                icon={<FlameIcon className="size-4 text-magy-error" />}
                label={t('finance.totals.hot')}
                value={moneyUAH(hot)}
                valueClass="text-magy-text"
              />
              <Stat
                icon={<SnowflakeIcon className="size-4 text-magy-teal-primary" />}
                label={t('finance.totals.cold')}
                value={moneyUAH(cold)}
                valueClass="text-magy-text"
                hint={reserveFromCold ? reserveHint : undefined}
              />
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-magy-teal-primary/40 overflow-hidden">
              <div className="h-full rounded-full bg-magy-error" style={{ width: `${hotShare}%` }} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// #endregion
