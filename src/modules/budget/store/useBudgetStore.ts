import { create } from 'zustand';
import { toast } from 'sonner';
import type { Currency, Transaction, Wallet } from '@/types';
import { db } from '@/lib/db';
import { useI18nStore } from '@/i18n/useI18nStore';
import { todayDateString } from '@/modules/tasks/dateUtils';

/** Manual exchange rates: how many UAH one unit of the currency costs. */
export interface ExchangeRates {
  UAH: 1;
  USD: number;
  EUR: number;
}

/** Default manual rates (the user can override them in the module). */
const DEFAULT_RATES: ExchangeRates = { UAH: 1, USD: 41, EUR: 45 };

/** Preset expense/income categories (labels are translated in the UI). */
export const EXPENSE_CATEGORIES = [
  'finance.category.food',
  'finance.category.coffee',
  'finance.category.transport',
  'finance.category.tech',
  'finance.category.entertainment',
  'finance.category.health',
  'finance.category.taxes',
  'finance.category.other',
] as const;

export type BudgetCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface WalletUpdates {
  name?: string;
  currency?: Currency;
  currentBalance?: number;
  isHotMoney?: boolean;
  /** Replaces the starting balance of the current month (reconciliation). */
  startOfMonthBalance?: number;
}

interface BudgetState {
  wallets: Wallet[];
  transactions: Transaction[];
  rates: ExchangeRates;
  init: () => Promise<void>;
  addWallet: (name: string, currency: Currency, balance: number, isHotMoney: boolean) => void;
  updateWallet: (id: string, updates: WalletUpdates) => void;
  deleteWallet: (id: string) => void;
  addTransaction: (
    walletId: string,
    amount: number,
    category: BudgetCategory,
    note?: string,
    at?: string
  ) => void;
  deleteTransaction: (id: string) => void;
  setRates: (rates: ExchangeRates) => void;
}

/**
 * Budget store (module 9): wallets in multiple currencies, transactions, and
 * manual exchange rates. Totals are computed in the module (and helpers here)
 * so everything stays Local-First with the same write-through pattern.
 */
export const useBudgetStore = create<BudgetState>((set, get) => ({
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

  addWallet: (name, currency, balance, isHotMoney) => {
    const wallet: Wallet = {
      id: crypto.randomUUID(),
      name,
      currency,
      startOfMonthBalance: balance,
      currentBalance: balance,
      isHotMoney,
    };
    const wallets = [...get().wallets, wallet];
    set({ wallets });
    void db.wallets.bulkPut(wallets);
    toast.success(useI18nStore.getState().t('toast.walletCreated'));
  },

  updateWallet: (id, updates) => {
    const wallets = get().wallets.map((wallet) =>
      wallet.id === id ? { ...wallet, ...updates } : wallet
    );
    set({ wallets });
    void db.wallets.bulkPut(wallets);
    toast.success(useI18nStore.getState().t('toast.walletUpdated'));
  },

  deleteWallet: (id) => {
    const wallets = get().wallets.filter((wallet) => wallet.id !== id);
    set({ wallets });
    void db.wallets.delete(id);
    void db.wallets.bulkPut(wallets);
    toast.success(useI18nStore.getState().t('toast.walletDeleted'));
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
    /** Adjust the wallet's balance: expense (negative) or income (positive). */
    const wallets = get().wallets.map((wallet) =>
      wallet.id === walletId
        ? { ...wallet, currentBalance: wallet.currentBalance + amount }
        : wallet
    );
    const transactions = [transaction, ...get().transactions];
    set({ wallets, transactions });
    void db.wallets.bulkPut(wallets);
    void db.transactions.bulkPut(transactions);
    toast.success(useI18nStore.getState().t('toast.transactionAdded'));
  },

  deleteTransaction: (id) => {
    const transaction = get().transactions.find((t) => t.id === id);
    const transactions = get().transactions.filter((t) => t.id !== id);
    /** Revert the wallet balance change. */
    let wallets = get().wallets;
    if (transaction) {
      wallets = wallets.map((wallet) =>
        wallet.id === transaction.walletId
          ? { ...wallet, currentBalance: wallet.currentBalance - transaction.amount }
          : wallet
      );
    }
    set({ transactions, wallets });
    void db.transactions.delete(id);
    void db.transactions.bulkPut(transactions);
    void db.wallets.bulkPut(wallets);
    toast.success(useI18nStore.getState().t('toast.transactionDeleted'));
  },

  setRates: (rates) => set({ rates }),
}));

/** Converts a currency amount into UAH using the stored rates. */
export const toUAH = (amount: number, currency: Currency, rates: ExchangeRates): number =>
  amount * (currency === 'UAH' ? 1 : rates[currency] ?? 1);

/** Currency symbol helper. */
export const currencySymbol = (currency: Currency): string =>
  currency === 'UAH' ? '₴' : currency === 'USD' ? '$' : '€';

/**
 * Formats an amount with its currency symbol. Thousands are separated with a
 * narrow space (45 000), decimals use a comma (1 234,50) — uk-UA style.
 */
export const formatMoney = (amount: number, currency: Currency): string =>
  `${formatAmount(amount)} ${currencySymbol(currency)}`;

/**
 * Today's date key (YYYY-MM-DD) used to group transactions by day/week.
 */
export const todayKey = (): string => todayDateString();

/** Sums a currency amount into UAH and formats it (for totals). */
export const formatUAH = (amount: number): string => `${formatAmount(amount)} ₴`;

/**
 * Number formatting shared by every money display: narrow-space thousands
 * separator and up to two decimal digits.
 */
const formatAmount = (amount: number): string =>
  amount.toLocaleString('uk-UA', { maximumFractionDigits: 2 });
