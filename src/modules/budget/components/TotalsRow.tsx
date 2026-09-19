import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { WalletIcon, PiggyBankIcon, FlameIcon, SnowflakeIcon } from 'lucide-react';
import { moneyUAH } from '../utils';
import { CARD_CLASS } from '../types';
import type { TotalsRowProps } from '../types';

// #region Internal helpers

const Tile: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  valueClass: string;
  hint?: string;
}> = ({ icon, label, value, valueClass, hint }) => (
  <Card className={CARD_CLASS}>
    <CardContent className="pt-5">
      <div className="flex items-center gap-2 text-magy-muted text-xs">
        {icon}
        {label}
      </div>
      <p className={`mt-1 text-xl font-bold ${valueClass}`}>{value}</p>
      {hint && <p className="mt-1 text-[11px] text-magy-muted">{hint}</p>}
    </CardContent>
  </Card>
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

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <Tile
        icon={<WalletIcon className="size-4 text-magy-lime-primary" />}
        label={t('finance.totals.total')}
        value={moneyUAH(total)}
        valueClass="text-magy-lime-text"
      />
      <Tile
        icon={<FlameIcon className="size-4 text-magy-error" />}
        label={t('finance.totals.hot')}
        value={moneyUAH(hot)}
        valueClass="text-magy-text"
      />
      <Tile
        icon={<SnowflakeIcon className="size-4 text-magy-teal-primary" />}
        label={t('finance.totals.cold')}
        value={moneyUAH(cold)}
        valueClass="text-magy-text"
        hint={reserveFromCold ? reserveHint : undefined}
      />
      <Tile
        icon={<PiggyBankIcon className="size-4 text-magy-violet-primary" />}
        label={t('finance.totals.available')}
        value={moneyUAH(available)}
        valueClass="text-magy-violet-text"
        hint={reserveFromCold ? undefined : reserveHint}
      />
    </div>
  );
};

// #endregion
