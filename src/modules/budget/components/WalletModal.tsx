import React, { useEffect, useState } from 'react';
import type { Currency, Wallet } from '@/types';
import { useBudgetStore, formatMoney } from '../store/useBudgetStore';
import { BALANCE_EPSILON } from '../types';
import { useT } from '@/i18n/useI18nStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { FormError } from '@/components/ui/form-error';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

const CURRENCIES: { value: Currency; labelKey: string; symbol: string }[] = [
  { value: 'UAH', labelKey: 'finance.currency.uah', symbol: '₴' },
  { value: 'USD', labelKey: 'finance.currency.usd', symbol: '$' },
  { value: 'EUR', labelKey: 'finance.currency.eur', symbol: '€' },
];

interface WalletModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Existing wallet for editing; undefined when creating a new one.
  wallet?: Wallet;
}

export const WalletModal: React.FC<WalletModalProps> = ({ open, onOpenChange, wallet }) => {
  const t = useT();
  const addWallet = useBudgetStore((state) => state.addWallet);
  const updateWallet = useBudgetStore((state) => state.updateWallet);
  const reconcileWallet = useBudgetStore((state) => state.reconcileWallet);
  const rates = useBudgetStore((state) => state.rates);
  const changeWalletCurrency = useBudgetStore((state) => state.changeWalletCurrency);

  const [name, setName] = useState(wallet?.name ?? '');
  const [currency, setCurrency] = useState<Currency>(wallet?.currency ?? 'UAH');
  const [balance, setBalance] = useState<number>(wallet?.currentBalance ?? 0);
  const [isHotMoney, setIsHotMoney] = useState<boolean>(wallet?.isHotMoney ?? true);
  const [isSavings, setIsSavings] = useState<boolean>(wallet?.isSavings ?? false);
  const [nameError, setNameError] = useState(false);

  // The dialog stays mounted, so re-sync fields when it opens (editing a
  // different wallet than the previous time).
  useEffect(() => {
    if (open) {
      setName(wallet?.name ?? '');
      setCurrency(wallet?.currency ?? 'UAH');
      setBalance(wallet?.currentBalance ?? 0);
      setIsHotMoney(wallet?.isHotMoney ?? true);
      setIsSavings(wallet?.isSavings ?? false);
    }
  }, [open, wallet]);

  // Switching currency converts the amount by the current rate — the money in
  // the wallet does not change, only the unit it is written in.
  const changeCurrency = (next: Currency) => {
    if (next === currency) return;
    const inUAH = balance * (currency === 'UAH' ? 1 : (rates[currency] ?? 1));
    setBalance(Math.round((inUAH / (next === 'UAH' ? 1 : (rates[next] ?? 1))) * 100) / 100);
    setCurrency(next);
  };

  // The wallet balance to compare against, expressed in the currently picked
  // currency — so switching currency alone never looks like a correction.
  const walletBalanceHere = wallet
    ? Math.round(
        wallet.currentBalance *
          ((wallet.currency === 'UAH' ? 1 : (rates[wallet.currency] ?? 1)) /
            (currency === 'UAH' ? 1 : (rates[currency] ?? 1))) *
          100
      ) / 100
    : 0;

  const pendingDelta = wallet ? Math.round((balance - walletBalanceHere) * 100) / 100 : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    if (wallet) {
      // The balance is only ever moved by a transaction, so editing it here
      // books a visible correction instead of silently rewriting the total.
      // Currency first: it converts past amounts, so the reconciliation below
      // compares like with like.
      if (currency !== wallet.currency) changeWalletCurrency(wallet.id, currency);
      updateWallet(wallet.id, { name: name.trim(), isHotMoney, isSavings: isHotMoney && isSavings });
      reconcileWallet(wallet.id, balance);
    } else {
      addWallet(name.trim(), currency, balance, isHotMoney, isHotMoney && isSavings);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {wallet ? t('finance.wallet.editTitle') : t('finance.wallet.newTitle')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.wallet.name')}</label>
            <Input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError && e.target.value.trim()) setNameError(false);
              }}
              placeholder={t('finance.wallet.namePlaceholder')}
              aria-invalid={nameError}
              className={cn(
                'bg-magy-surface-2 border-magy-border text-magy-text',
                nameError && 'border-magy-error-text/70 focus:border-magy-error-text'
              )}
            />
            <FormError message={nameError ? t('finance.wallet.nameRequired') : undefined} />
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-2 block">{t('finance.wallet.currency')}</label>
            <div className="flex gap-2 flex-wrap">
              {CURRENCIES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => changeCurrency(option.value)}
                  className={`px-3 py-1.5 rounded-md border text-sm cursor-pointer transition-colors ${
                    currency === option.value
                      ? 'border-magy-lime-primary bg-magy-surface-2 text-magy-lime-text'
                      : 'border-magy-border text-magy-muted hover:text-magy-text'
                  }`}
                >
                  {option.symbol} {t(option.labelKey)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.wallet.balance')}</label>
            <DraftNumberInput
              value={balance}
              step={0.01}
              onChange={setBalance}
              className="bg-magy-surface-2 border-magy-border text-magy-text"
            />
            {wallet && Math.abs(pendingDelta) >= BALANCE_EPSILON && (
              <p className="mt-1 text-[11px] text-magy-muted">
                {t('finance.wallet.balanceAdjustHint', {
                  amount: `${pendingDelta > 0 ? '+' : '−'}${formatMoney(
                    Math.abs(pendingDelta),
                    currency
                  )}`,
                })}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm text-magy-text block">{t('finance.wallet.hot')}</span>
              <span className="text-[11px] text-magy-muted">{t('finance.wallet.hotHint')}</span>
            </div>
            <Switch checked={isHotMoney} onCheckedChange={setIsHotMoney} />
          </div>

          {isHotMoney && (
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm text-magy-text block">{t('finance.wallet.savings')}</span>
                <span className="text-[11px] text-magy-muted">{t('finance.wallet.savingsHint')}</span>
              </div>
              <Switch checked={isSavings} onCheckedChange={setIsSavings} />
            </div>
          )}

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
              {t('goals.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
