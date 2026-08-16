import React, { useEffect, useState } from 'react';
import { useBudgetStore, EXPENSE_CATEGORIES, type BudgetCategory } from '../store/useBudgetStore';
import { useT } from '@/i18n/useI18nStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { FormError } from '@/components/ui/form-error';

interface TransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-selects a wallet when opened from its card. */
  defaultWalletId?: string;
  /** Defaults the transaction to income (positive amount). */
  defaultIncome?: boolean;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  onOpenChange,
  defaultWalletId,
  defaultIncome,
}) => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const addTransaction = useBudgetStore((state) => state.addTransaction);

  const [walletId, setWalletId] = useState(defaultWalletId ?? '');
  const [income, setIncome] = useState(defaultIncome ?? false);
  const [amount, setAmount] = useState<number>(0);
  const [category, setCategory] = useState<BudgetCategory>('finance.category.other');
  const [note, setNote] = useState('');
  /** Validation: the fields that failed on the last submit attempt. */
  const [errorWallet, setErrorWallet] = useState(false);
  const [errorAmount, setErrorAmount] = useState(false);

  /**
   * The dialog stays mounted, so reset fields every time it opens — the
   * defaults (wallet, income/expense) can differ per open.
   */
  useEffect(() => {
    if (open) {
      setWalletId(defaultWalletId ?? '');
      setIncome(defaultIncome ?? false);
      setAmount(0);
      setNote('');
    }
  }, [open, defaultWalletId, defaultIncome]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const walletMissing = !walletId;
    const amountInvalid = amount <= 0;
    setErrorWallet(walletMissing);
    setErrorAmount(amountInvalid);
    if (walletMissing || amountInvalid) return;
    const signed = income ? amount : -amount;
    addTransaction(walletId, signed, category, note.trim() || undefined);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t('finance.transaction.newTitle')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.transaction.wallet')}</label>
            <select
              value={walletId}
              onChange={(e) => {
                setWalletId(e.target.value);
                if (errorWallet && e.target.value) setErrorWallet(false);
              }}
              aria-invalid={errorWallet}
              className={`w-full bg-magy-surface-2 border rounded-md p-2 text-sm text-magy-text ${
                errorWallet ? 'border-magy-error-text/70' : 'border-magy-border'
              }`}
            >
              <option value="">—</option>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>
                  {wallet.name}
                </option>
              ))}
            </select>
            <FormError message={errorWallet ? t('finance.transaction.walletRequired') : undefined} />
          </div>

          <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1">
            {[false, true].map((isIncome) => (
              <button
                key={String(isIncome)}
                type="button"
                onClick={() => setIncome(isIncome)}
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
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.transaction.amount')}</label>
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
            <FormError message={errorAmount ? t('finance.transaction.amountRequired') : undefined} />
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.transaction.category')}</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BudgetCategory)}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
            >
              {EXPENSE_CATEGORIES.map((key) => (
                <option key={key} value={key}>
                  {t(key)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.transaction.note')}</label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('finance.transaction.notePlaceholder')}
              className="bg-magy-surface-2 border-magy-border text-magy-text"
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
              {t('finance.transaction.add')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
