import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { toast } from 'sonner';
import type { Currency, Transaction, Wallet } from '@/types';
import { db } from '@/lib/db';
import { putChanged } from '@/lib/putChanged';
import { t } from '@/utils/i18n';
import {
  ADJUSTMENT_CATEGORY,
  BALANCE_EPSILON,
  DEFAULT_EXPENSE_CATEGORY,
  TRANSFER_CATEGORY,
  type AnyCategory,
  type TransactionUpdates,
  type WalletUpdates,
} from '../types';

// #region Types

export interface ExchangeRates {
  UAH: 1;
  USD: number;
  EUR: number;
}

interface BudgetState {
  wallets: Wallet[];
  transactions: Transaction[];
  rates: ExchangeRates;
  init: () => Promise<void>;
  addWallet: (
    name: string,
    currency: Currency,
    balance: number,
    isHotMoney: boolean,
    isSavings?: boolean
  ) => void;
  updateWallet: (id: string, updates: WalletUpdates) => void;
  // Rewrites a wallet's currency, converting its balance and every past
  // transaction by the current rate (amounts are stored in wallet currency).
  changeWalletCurrency: (id: string, currency: Currency) => void;
  deleteWallet: (id: string) => void;
  addTransaction: (
    walletId: string,
    amount: number,
    category: AnyCategory,
    note?: string,
    at?: string
  ) => void;
  updateTransaction: (id: string, updates: TransactionUpdates) => void;
  deleteTransaction: (id: string) => void;
  transfer: (fromWalletId: string, toWalletId: string, amount: number, note?: string) => void;
  // Sets a wallet to the balance the bank shows, booking the difference as a
  // visible adjustment transaction. Returns the delta (0 = nothing to do).
  reconcileWallet: (walletId: string, finalBalance: number, note?: string) => number;
  // Same for several wallets at once; returns how many were corrected.
  reconcileWallets: (targets: { walletId: string; finalBalance: number }[], note?: string) => number;
  setRates: (rates: ExchangeRates) => void;
}

// #endregion

// #region Constants

const DEFAULT_RATES: ExchangeRates = { UAH: 1, USD: 41, EUR: 45 };

const UAH_SYMBOL = '₴';

const USD_SYMBOL = '$';

const EUR_SYMBOL = '€';

const MAX_FRACTION_DIGITS = 2;

const MONEY_LOCALE = 'uk-UA';

// #endregion

// #region Internal helpers

const applyBalance = (wallets: Wallet[], walletId: string, delta: number): Wallet[] =>
  wallets.map((wallet) =>
    wallet.id === walletId ? { ...wallet, currentBalance: wallet.currentBalance + delta } : wallet
  );

const formatAmount = (amount: number): string =>
  amount.toLocaleString(MONEY_LOCALE, { maximumFractionDigits: MAX_FRACTION_DIGITS });

// Toast with an «undo» action — deleting money records is easy to misclick
// and, without this, unrecoverable.
const undoToast = (message: string, onUndo: () => void): void => {
  toast.success(message, { action: { label: t('toast.undo'), onClick: onUndo } });
};

// #endregion

// #region Store

export const useBudgetStore = create<BudgetState>()(
  persist(
    (set, get) => ({
      wallets: [],
      transactions: [],
      rates: DEFAULT_RATES,

      init: async () => {
        const [wallets, transactions] = await Promise.all([
          db.wallets.toArray(),
          db.transactions.toArray(),
        ]);
        set({ wallets, transactions });
      },

      addWallet: (name, currency, balance, isHotMoney, isSavings) => {
        const wallet: Wallet = {
          id: crypto.randomUUID(),
          name,
          currency,
          startOfMonthBalance: balance,
          currentBalance: balance,
          isHotMoney,
          isSavings,
        };
        const wallets = [...get().wallets, wallet];
        set({ wallets });
        void putChanged(db.wallets, wallets);
        toast.success(t('toast.walletCreated'));
      },

      updateWallet: (id, updates) => {
        const wallets = get().wallets.map((wallet) =>
          wallet.id === id ? { ...wallet, ...updates } : wallet
        );
        set({ wallets });
        void putChanged(db.wallets, wallets);
        toast.success(t('toast.walletUpdated'));
      },

      changeWalletCurrency: (id, currency) => {
        const { wallets: current, transactions: all, rates } = get();
        const wallet = current.find((item) => item.id === id);
        if (!wallet || wallet.currency === currency) return;

        const factor =
          (wallet.currency === 'UAH' ? 1 : (rates[wallet.currency] ?? 1)) /
          (currency === 'UAH' ? 1 : (rates[currency] ?? 1));
        const convert = (amount: number) => Math.round(amount * factor * 100) / 100;

        const wallets = current.map((item) =>
          item.id === id
            ? {
                ...item,
                currency,
                currentBalance: convert(item.currentBalance),
                startOfMonthBalance:
                  item.startOfMonthBalance === undefined
                    ? item.startOfMonthBalance
                    : convert(item.startOfMonthBalance),
              }
            : item
        );
        const transactions = all.map((transaction) =>
          transaction.walletId === id
            ? { ...transaction, amount: convert(transaction.amount) }
            : transaction
        );

        set({ wallets, transactions });
        void putChanged(db.wallets, wallets);
        void putChanged(db.transactions, transactions);
      },

      deleteWallet: (id) => {
        const wallet = get().wallets.find((item) => item.id === id);
        if (!wallet) return;
        const orphaned = get().transactions.filter((transaction) => transaction.walletId === id);
        const transactions = get().transactions.filter((transaction) => transaction.walletId !== id);
        const wallets = get().wallets.filter((item) => item.id !== id);

        set({ wallets, transactions });
        void db.wallets.delete(id);
        void db.transactions.bulkDelete(orphaned.map((transaction) => transaction.id));

        undoToast(t('toast.walletDeleted'), () => {
          if (get().wallets.some((item) => item.id === id)) return;
          const restoredWallets = [...get().wallets, wallet];
          const restoredTransactions = [...orphaned, ...get().transactions];
          set({ wallets: restoredWallets, transactions: restoredTransactions });
          void putChanged(db.wallets, restoredWallets);
          void putChanged(db.transactions, restoredTransactions);
        });
      },

      addTransaction: (walletId, amount, category, note, at) => {
        const transaction: Transaction = {
          id: crypto.randomUUID(),
          walletId,
          amount,
          category,
          note,
          at: at ?? new Date().toISOString(),
        };
        const wallets = applyBalance(get().wallets, walletId, amount);
        const transactions = [transaction, ...get().transactions];

        set({ wallets, transactions });
        void putChanged(db.wallets, wallets);
        void putChanged(db.transactions, transactions);
        toast.success(t('toast.transactionAdded'));
      },

      updateTransaction: (id, updates) => {
        const current = get().transactions.find((transaction) => transaction.id === id);
        if (!current) return;

        const next: Transaction = {
          ...current,
          ...updates,
          note: 'note' in updates ? updates.note : current.note,
        };

        const wallets = applyBalance(get().wallets, current.walletId, next.amount - current.amount);
        const transactions = get().transactions.map((transaction) =>
          transaction.id === id ? next : transaction
        );

        set({ wallets, transactions });
        void putChanged(db.wallets, wallets);
        void putChanged(db.transactions, transactions);
        toast.success(t('toast.transactionUpdated'));
      },

      deleteTransaction: (id) => {
        const transaction = get().transactions.find((item) => item.id === id);
        if (!transaction) return;

        const transactions = get().transactions.filter((item) => item.id !== id);
        const wallets = applyBalance(get().wallets, transaction.walletId, -transaction.amount);

        set({ transactions, wallets });
        void db.transactions.delete(id);
        void putChanged(db.wallets, wallets);

        undoToast(t('toast.transactionDeleted'), () => {
          // The wallet may be gone by now (deleted after this transaction) —
          // restoring an orphaned transaction would corrupt the totals.
          if (!get().wallets.some((wallet) => wallet.id === transaction.walletId)) return;
          const restored = [transaction, ...get().transactions];
          const rebalanced = applyBalance(
            get().wallets,
            transaction.walletId,
            transaction.amount
          );
          set({ transactions: restored, wallets: rebalanced });
          void putChanged(db.transactions, restored);
          void putChanged(db.wallets, rebalanced);
        });
      },

      transfer: (fromWalletId, toWalletId, amount, note) => {
        if (fromWalletId === toWalletId || amount <= 0) return;
        const { wallets: current, rates } = get();
        const from = current.find((wallet) => wallet.id === fromWalletId);
        const to = current.find((wallet) => wallet.id === toWalletId);
        if (!from || !to) return;

        const at = new Date().toISOString();
        const received = toUAH(amount, from.currency, rates) / (to.currency === 'UAH' ? 1 : rates[to.currency]);

        const out: Transaction = {
          id: crypto.randomUUID(),
          walletId: fromWalletId,
          amount: -amount,
          category: TRANSFER_CATEGORY,
          note,
          at,
        };
        const income: Transaction = {
          id: crypto.randomUUID(),
          walletId: toWalletId,
          amount: received,
          category: TRANSFER_CATEGORY,
          note,
          at,
        };

        const wallets = applyBalance(applyBalance(current, fromWalletId, -amount), toWalletId, received);
        const transactions = [income, out, ...get().transactions];

        set({ wallets, transactions });
        void putChanged(db.wallets, wallets);
        void putChanged(db.transactions, transactions);
        toast.success(t('toast.transferDone'));
      },

      reconcileWallet: (walletId, finalBalance, note) => {
        const wallet = get().wallets.find((item) => item.id === walletId);
        if (!wallet) return 0;
        const delta = Math.round((finalBalance - wallet.currentBalance) * 100) / 100;
        if (Math.abs(delta) < BALANCE_EPSILON) return 0;

        // Builds the transaction here rather than through addTransaction so
        // the caller gets one «corrected» toast, not a generic «added» one.
        const transaction: Transaction = {
          id: crypto.randomUUID(),
          walletId,
          amount: delta,
          category: ADJUSTMENT_CATEGORY,
          note,
          at: new Date().toISOString(),
        };
        const wallets = applyBalance(get().wallets, walletId, delta);
        const transactions = [transaction, ...get().transactions];

        set({ wallets, transactions });
        void putChanged(db.wallets, wallets);
        void putChanged(db.transactions, transactions);
        undoToast(
          t('toast.walletReconciled', {
            amount: `${delta > 0 ? '+' : '−'}${formatMoney(Math.abs(delta), wallet.currency)}`,
          }),
          () => {
            if (!get().transactions.some((item) => item.id === transaction.id)) return;
            const kept = get().transactions.filter((item) => item.id !== transaction.id);
            const rolledBack = applyBalance(get().wallets, walletId, -delta);
            set({ transactions: kept, wallets: rolledBack });
            void db.transactions.delete(transaction.id);
            void putChanged(db.wallets, rolledBack);
          }
        );
        return delta;
      },

      reconcileWallets: (targets, note) => {
        const current = get();
        const pending = targets
          .map(({ walletId, finalBalance }) => {
            const wallet = current.wallets.find((item) => item.id === walletId);
            if (!wallet) return undefined;
            const delta = Math.round((finalBalance - wallet.currentBalance) * 100) / 100;
            return Math.abs(delta) < BALANCE_EPSILON ? undefined : { walletId, delta };
          })
          .filter((item): item is { walletId: string; delta: number } => item !== undefined);
        if (pending.length === 0) return 0;

        const at = new Date().toISOString();
        const created: Transaction[] = pending.map(({ walletId, delta }) => ({
          id: crypto.randomUUID(),
          walletId,
          amount: delta,
          category: ADJUSTMENT_CATEGORY,
          note,
          at,
        }));
        const wallets = pending.reduce(
          (acc, { walletId, delta }) => applyBalance(acc, walletId, delta),
          current.wallets
        );
        const transactions = [...created, ...current.transactions];

        set({ wallets, transactions });
        void putChanged(db.wallets, wallets);
        void putChanged(db.transactions, transactions);

        const createdIds = new Set(created.map((transaction) => transaction.id));
        undoToast(t('toast.walletsReconciled', { count: pending.length }), () => {
          const rolledBack = pending.reduce(
            (acc, { walletId, delta }) => applyBalance(acc, walletId, -delta),
            get().wallets
          );
          const kept = get().transactions.filter(
            (transaction) => !createdIds.has(transaction.id)
          );
          set({ wallets: rolledBack, transactions: kept });
          void putChanged(db.wallets, rolledBack);
          void db.transactions.bulkDelete([...createdIds]);
        });
        return pending.length;
      },

      setRates: (rates) => set({ rates }),
    }),
    {
      name: 'magy-budget-storage',
      // Exchange rates are user config, not entity data — the wallets and
      // transactions themselves live in IndexedDB and reload via init().
      partialize: (state) => ({ rates: state.rates }),
    }
  )
);

// #endregion

// #region Public API

export const toUAH = (amount: number, currency: Currency, rates: ExchangeRates): number =>
  amount * (currency === 'UAH' ? 1 : (rates[currency] ?? 1));

export const currencySymbol = (currency: Currency): string =>
  currency === 'UAH' ? UAH_SYMBOL : currency === 'USD' ? USD_SYMBOL : EUR_SYMBOL;

export const formatMoney = (amount: number, currency: Currency): string =>
  `${formatAmount(amount)} ${currencySymbol(currency)}`;

export const formatUAH = (amount: number): string => `${formatAmount(amount)} ${UAH_SYMBOL}`;

export const DEFAULT_CATEGORY = DEFAULT_EXPENSE_CATEGORY;

// #endregion
