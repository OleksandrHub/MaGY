import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { PencilIcon, Trash2Icon } from 'lucide-react';
import { formatMoney } from '../store/useBudgetStore';
import { categoryEmoji, categoryLabel, isTransfer } from '../utils';
import type { TransactionRowProps } from '../types';

// #region Component

export const TransactionRow: React.FC<TransactionRowProps> = ({
  transaction,
  wallet,
  onEdit,
  onDelete,
}) => {
  const t = useT();
  const isIncome = transaction.amount >= 0;

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-magy-surface-2 px-3 py-2 text-sm">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-base shrink-0">{categoryEmoji(transaction.category)}</span>
        <div className="min-w-0">
          <p className="truncate text-magy-text">{categoryLabel(transaction.category, t)}</p>
          <p className="text-[11px] text-magy-muted truncate">
            {wallet?.name}
            {transaction.note ? ` · ${transaction.note}` : ''} · {transaction.at.slice(11, 16)}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span
          className={isIncome ? 'font-bold text-magy-teal-text' : 'font-bold text-magy-error-text'}
        >
          {isIncome ? '+' : '−'}
          {wallet ? formatMoney(Math.abs(transaction.amount), wallet.currency) : ''}
        </span>
        {!isTransfer(transaction) && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={t('goals.editAria')}
            onClick={() => onEdit(transaction)}
            className="text-magy-muted hover:text-magy-lime-text"
          >
            <PencilIcon />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={t('goals.deleteAria')}
          onClick={() => onDelete(transaction.id)}
          className="text-magy-muted hover:text-magy-error-text"
        >
          <Trash2Icon />
        </Button>
      </div>
    </div>
  );
};

// #endregion
