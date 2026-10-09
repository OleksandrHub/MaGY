import React, { useState } from 'react';
import { useBudgetStore, formatMoney } from '../store/useBudgetStore';
import { useT } from '@/i18n/useI18nStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { BALANCE_EPSILON, SURFACE_ROW_CLASS } from '../types';
import type { ReconcileModalProps } from '../types';

// #region Component

export const ReconcileModal: React.FC<ReconcileModalProps> = ({ open, onOpenChange }) => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const reconcileWallets = useBudgetStore((state) => state.reconcileWallets);

  // Keyed by wallet id; absent = left untouched, so an empty form is a no-op.
  const [drafts, setDrafts] = useState<Record<string, number>>({});

  const deltaFor = (walletId: string, currentBalance: number): number => {
    const typed = drafts[walletId];
    if (typed === undefined) return 0;
    return Math.round((typed - currentBalance) * 100) / 100;
  };

  const pending = wallets.filter(
    (wallet) => Math.abs(deltaFor(wallet.id, wallet.currentBalance)) >= BALANCE_EPSILON
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending.length === 0) return;
    reconcileWallets(
      pending.map((wallet) => ({ walletId: wallet.id, finalBalance: drafts[wallet.id] }))
    );
    setDrafts({});
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t('finance.reconcile.title')}
          </DialogTitle>
          <DialogDescription className="text-xs text-magy-muted">
            {t('finance.reconcile.hint')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-2">
          <div className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto">
            {wallets.map((wallet) => {
              const delta = deltaFor(wallet.id, wallet.currentBalance);
              const changed = Math.abs(delta) >= BALANCE_EPSILON;
              return (
                <div key={wallet.id} className={SURFACE_ROW_CLASS}>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <span className="text-sm font-bold text-magy-text block truncate">
                        {wallet.name}
                      </span>
                      <span className="text-[11px] text-magy-muted">
                        {t('finance.reconcile.current', {
                          amount: formatMoney(wallet.currentBalance, wallet.currency),
                        })}
                      </span>
                    </div>
                    <div className="w-32 shrink-0">
                      <DraftNumberInput
                        value={drafts[wallet.id] ?? wallet.currentBalance}
                        step={0.01}
                        aria-label={`${wallet.name} — ${t('finance.reconcile.inBank')}`}
                        onChange={(value) =>
                          setDrafts((prev) => ({ ...prev, [wallet.id]: value }))
                        }
                        className="bg-magy-surface border-magy-border text-magy-text text-sm"
                      />
                    </div>
                  </div>
                  {changed && (
                    <p
                      className={`mt-1.5 text-[11px] font-bold ${
                        delta > 0 ? 'text-magy-teal-text' : 'text-magy-error-text'
                      }`}
                    >
                      {delta > 0 ? '+' : '−'}
                      {formatMoney(Math.abs(delta), wallet.currency)}{' '}
                      {t(
                        delta > 0
                          ? 'finance.transaction.income'
                          : 'finance.transaction.expense'
                      )}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <DialogFooter className="mt-1">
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
              disabled={pending.length === 0}
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold disabled:opacity-50"
            >
              {pending.length > 0
                ? t('finance.reconcile.applyCount', { count: pending.length })
                : t('finance.reconcile.apply')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
