import React, { useState } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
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
import { categoriesFor, categoryEmoji, isIncomeCategory } from '../utils';
import {
  DEFAULT_EXPENSE_CATEGORY,
  DEFAULT_INCOME_CATEGORY,
  INPUT_CLASS,
  SELECT_CLASS,
} from '../types';
import type { BudgetCategory, TransactionModalProps } from '../types';

// #region Component

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  onOpenChange,
  defaultWalletId,
  defaultIncome,
  transaction,
}) => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const addTransaction = useBudgetStore((state) => state.addTransaction);
  const updateTransaction = useBudgetStore((state) => state.updateTransaction);

  const isEditing = transaction !== undefined;
  const initialIncome = transaction ? transaction.amount >= 0 : (defaultIncome ?? false);

  const [walletId, setWalletId] = useState(transaction?.walletId ?? defaultWalletId ?? '');
  const [income, setIncome] = useState(initialIncome);
  const [amount, setAmount] = useState(transaction ? Math.abs(transaction.amount) : 0);
  const [category, setCategory] = useState<BudgetCategory>(
    (transaction?.category as BudgetCategory) ??
      (initialIncome ? DEFAULT_INCOME_CATEGORY : DEFAULT_EXPENSE_CATEGORY)
  );
  const [note, setNote] = useState(transaction?.note ?? '');
  const [errorWallet, setErrorWallet] = useState(false);
  const [errorAmount, setErrorAmount] = useState(false);

  const switchKind = (asIncome: boolean) => {
    setIncome(asIncome);
    if (isIncomeCategory(category) !== asIncome) {
      setCategory(asIncome ? DEFAULT_INCOME_CATEGORY : DEFAULT_EXPENSE_CATEGORY);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const walletMissing = !walletId;
    const amountInvalid = amount <= 0;
    setErrorWallet(walletMissing);
    setErrorAmount(amountInvalid);
    if (walletMissing || amountInvalid) return;

    const signed = income ? amount : -amount;
    if (transaction) {
      updateTransaction(transaction.id, { amount: signed, category, note: note.trim() || undefined });
    } else {
      addTransaction(walletId, signed, category, note.trim() || undefined);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t(isEditing ? 'finance.transaction.editTitle' : 'finance.transaction.newTitle')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t('finance.transaction.wallet')}
            </label>
            <select
              value={walletId}
              onChange={(event) => {
                setWalletId(event.target.value);
                if (errorWallet && event.target.value) setErrorWallet(false);
              }}
              disabled={isEditing}
              aria-invalid={errorWallet}
              className={`${SELECT_CLASS} ${errorWallet ? 'border-magy-error-text/70' : ''} ${
                isEditing ? 'opacity-60' : ''
              }`}
            >
              <option value="">—</option>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>
                  {wallet.name}
                </option>
              ))}
            </select>
            <FormError
              message={errorWallet ? t('finance.transaction.walletRequired') : undefined}
            />
          </div>

          <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1">
            {[false, true].map((isIncome) => (
              <button
                key={String(isIncome)}
                type="button"
                onClick={() => switchKind(isIncome)}
                className={`flex-1 py-2 text-sm rounded-md cursor-pointer transition-colors ${
                  income === isIncome
                    ? isIncome
                      ? 'bg-magy-teal-primary text-magy-dark-bg font-bold'
                      : 'bg-magy-error text-magy-dark-bg font-bold'
                    : 'text-magy-muted hover:text-magy-text'
                }`}
              >
                {t(isIncome ? 'finance.transaction.income' : 'finance.transaction.expense')}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t('finance.transaction.amount')}
            </label>
            <DraftNumberInput
              value={amount}
              step={0.01}
              min={0}
              onChange={(value) => {
                setAmount(value);
                if (errorAmount && value > 0) setErrorAmount(false);
              }}
              className={`bg-magy-surface-2 text-magy-text ${
                errorAmount ? 'border-magy-error-text/70' : 'border-magy-border'
              }`}
            />
            <FormError
              message={errorAmount ? t('finance.transaction.amountRequired') : undefined}
            />
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t('finance.transaction.category')}
            </label>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as BudgetCategory)}
              className={SELECT_CLASS}
            >
              {categoriesFor(income).map((key) => (
                <option key={key} value={key}>
                  {categoryEmoji(key)} {t(key)}
                </option>
              ))}
            </select>
          </div>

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
              {t(isEditing ? 'finance.transaction.save' : 'finance.transaction.add')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
