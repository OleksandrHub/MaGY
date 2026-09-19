import React, { useState } from 'react';
import { useBudgetStore, formatMoney, toUAH } from '../store/useBudgetStore';
import { useT } from '@/i18n/useI18nStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { FormError } from '@/components/ui/form-error';
import { ArrowRightIcon } from 'lucide-react';
import { INPUT_CLASS, SELECT_CLASS } from '../types';
import type { TransferModalProps } from '../types';

// #region Component

export const TransferModal: React.FC<TransferModalProps> = ({ open, onOpenChange }) => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const rates = useBudgetStore((state) => state.rates);
  const transfer = useBudgetStore((state) => state.transfer);

  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const from = wallets.find((wallet) => wallet.id === fromId);
  const to = wallets.find((wallet) => wallet.id === toId);
  const converted =
    from && to && amount > 0
      ? toUAH(amount, from.currency, rates) / (to.currency === 'UAH' ? 1 : rates[to.currency])
      : 0;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!fromId || !toId) return setError(t('finance.transfer.walletsRequired'));
    if (fromId === toId) return setError(t('finance.transfer.sameWallet'));
    if (amount <= 0) return setError(t('finance.transaction.amountRequired'));
    if (from && amount > from.currentBalance) return setError(t('finance.transfer.insufficient'));

    transfer(fromId, toId, amount, note.trim() || undefined);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t('finance.transfer.title')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('finance.transfer.from')}
              </label>
              <select
                value={fromId}
                onChange={(event) => {
                  setFromId(event.target.value);
                  setError('');
                }}
                className={SELECT_CLASS}
              >
                <option value="">—</option>
                {wallets.map((wallet) => (
                  <option key={wallet.id} value={wallet.id}>
                    {wallet.name}
                  </option>
                ))}
              </select>
            </div>
            <ArrowRightIcon className="size-4 text-magy-muted mb-2.5" />
            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('finance.transfer.to')}
              </label>
              <select
                value={toId}
                onChange={(event) => {
                  setToId(event.target.value);
                  setError('');
                }}
                className={SELECT_CLASS}
              >
                <option value="">—</option>
                {wallets
                  .filter((wallet) => wallet.id !== fromId)
                  .map((wallet) => (
                    <option key={wallet.id} value={wallet.id}>
                      {wallet.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t('finance.transaction.amount')}
              {from ? ` (${from.currency})` : ''}
            </label>
            <DraftNumberInput
              value={amount}
              step={0.01}
              min={0}
              onChange={(value) => {
                setAmount(value);
                setError('');
              }}
              className={INPUT_CLASS}
            />
            {from && (
              <p className="text-[11px] text-magy-muted mt-1">
                {t('finance.transfer.available', {
                  amount: formatMoney(from.currentBalance, from.currency),
                })}
              </p>
            )}
          </div>

          {converted > 0 && to && from && from.currency !== to.currency && (
            <p className="text-xs text-magy-teal-text bg-magy-teal-primary/10 border border-magy-teal-primary/30 rounded-md px-3 py-2">
              {t('finance.transfer.converted', { amount: formatMoney(converted, to.currency) })}
            </p>
          )}

          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t('finance.transaction.note')}
            </label>
            <Input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('finance.transaction.notePlaceholder')}
              className={INPUT_CLASS}
            />
          </div>

          <FormError message={error || undefined} />

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-magy-muted hover:text-magy-text"
            >
              {t('delete.cancel')}
            </Button>
            <Button
              type="submit"
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
            >
              {t('finance.transfer.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
