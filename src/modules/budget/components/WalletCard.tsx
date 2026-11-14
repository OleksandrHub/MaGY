import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PencilIcon, Trash2Icon } from 'lucide-react';
import { formatMoney, toUAH } from '../store/useBudgetStore';
import { categoryEmoji, categoryLabel, moneyUAH, sortByAtDesc } from '../utils';
import { SURFACE_ROW_CLASS, WALLET_PREVIEW_COUNT } from '../types';
import type { WalletCardProps } from '../types';

// #region Component

export const WalletCard: React.FC<WalletCardProps> = ({
  wallet,
  transactions,
  rates,
  onEdit,
  onDelete,
  onAddTransaction,
}) => {
  const t = useT();
  const preview = sortByAtDesc(transactions).slice(0, WALLET_PREVIEW_COUNT);

  return (
    <div className={SURFACE_ROW_CLASS}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-magy-text">{wallet.name}</span>
            {wallet.isHotMoney ? (
              <Badge className="bg-magy-error/20! text-magy-error-text! border border-magy-error/40">
                🔥 {t('finance.hot')}
              </Badge>
            ) : (
              <Badge className="bg-magy-teal-primary/20! text-magy-teal-text! border border-magy-teal-primary/40">
                ❄️ {t('finance.cold')}
              </Badge>
            )}
            {wallet.isHotMoney && wallet.isSavings && (
              <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
                🏦 {t('finance.savingsBadge')}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-lg font-bold text-magy-lime-text">
            {formatMoney(wallet.currentBalance, wallet.currency)}
          </p>
          <p className="text-[11px] text-magy-muted">
            ≈ {moneyUAH(toUAH(wallet.currentBalance, wallet.currency, rates))}
          </p>
        </div>
        <div className="flex gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={t('goals.editAria')}
            onClick={() => onEdit(wallet.id)}
            className="text-magy-muted hover:text-magy-lime-text"
          >
            <PencilIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={t('goals.deleteAria')}
            onClick={() => onDelete(wallet)}
            className="text-magy-muted hover:text-magy-error-text"
          >
            <Trash2Icon />
          </Button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
          onClick={() => onAddTransaction(wallet.id, false)}
        >
          − {t('finance.transaction.expense')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
          onClick={() => onAddTransaction(wallet.id, true)}
        >
          + {t('finance.transaction.income')}
        </Button>
      </div>

      {preview.length > 0 && (
        <ul className="mt-2 space-y-1">
          {preview.map((transaction) => (
            <li
              key={transaction.id}
              className="flex items-center justify-between text-xs text-magy-muted"
            >
              <span className="flex items-center gap-1 min-w-0">
                <span>{categoryEmoji(transaction.category)}</span>
                <span className="truncate">{categoryLabel(transaction.category, t)}</span>
              </span>
              <span
                className={
                  transaction.amount >= 0 ? 'text-magy-teal-text' : 'text-magy-error-text'
                }
              >
                {transaction.amount >= 0 ? '+' : ''}
                {formatMoney(transaction.amount, wallet.currency)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

// #endregion
