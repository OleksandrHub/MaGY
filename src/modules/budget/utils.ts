import type { Transaction, Wallet } from '@/types';
import { toUAH, formatUAH, type ExchangeRates } from './store/useBudgetStore';
import { toDateString, addDays } from '@/modules/tasks/dateUtils';
import {
  ADJUSTMENT_CATEGORY,
  CATEGORY_EMOJI,
  EXPENSE_CATEGORIES,
  FALLBACK_EMOJI,
  INCOME_CATEGORIES,
  TRANSFER_CATEGORY,
} from './types';
import { HistoryPeriod } from './types';
import type { AnyCategory, BudgetCategory, CategoryTotal, DayGroup, HistoryPeriod as HistoryPeriodValue } from './types';

// #region Internal helpers

const DEFAULT_CURRENCY = 'UAH';

const currencyOf = (wallets: Wallet[], walletId: string) =>
  wallets.find((wallet) => wallet.id === walletId)?.currency ?? DEFAULT_CURRENCY;

// #endregion

// #region Public API

export const moneyUAH = (amount: number): string => formatUAH(Math.round(amount * 100) / 100);

export const categoryEmoji = (category: string): string =>
  CATEGORY_EMOJI[category] ?? FALLBACK_EMOJI;

export const isIncomeCategory = (category: string): boolean =>
  (INCOME_CATEGORIES as readonly string[]).includes(category);

export const isTransfer = (transaction: Transaction): boolean =>
  transaction.category === TRANSFER_CATEGORY;

export const categoriesFor = (income: boolean): readonly BudgetCategory[] =>
  income ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

// Everything the history filter can select, system categories included —
// transfers and corrections are visible there, so they must be filterable.
export const allCategories = (): readonly AnyCategory[] => [
  ...INCOME_CATEGORIES,
  ...EXPENSE_CATEGORIES,
  TRANSFER_CATEGORY,
  ADJUSTMENT_CATEGORY,
];

export const inUAH = (
  transaction: Transaction,
  wallets: Wallet[],
  rates: ExchangeRates
): number => toUAH(Math.abs(transaction.amount), currencyOf(wallets, transaction.walletId), rates);

export const sumUAH = (
  transactions: Transaction[],
  wallets: Wallet[],
  rates: ExchangeRates
): number =>
  transactions.reduce((sum, transaction) => sum + inUAH(transaction, wallets, rates), 0);

export const mondayKey = (today: Date = new Date()): string => {
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return toDateString(monday);
};

// First day of the current calendar month.
export const monthKey = (today: Date = new Date()): string =>
  toDateString(new Date(today.getFullYear(), today.getMonth(), 1));

export const weekTransactions = (transactions: Transaction[], from: string): Transaction[] =>
  transactions
    .filter((transaction) => transaction.at.slice(0, 10) >= from)
    .sort((a, b) => b.at.localeCompare(a.at));

export const categoryTotals = (
  transactions: Transaction[],
  wallets: Wallet[],
  rates: ExchangeRates,
  categories: readonly BudgetCategory[]
): CategoryTotal[] =>
  categories
    .map((category) => ({
      category,
      total: sumUAH(
        transactions.filter((transaction) => transaction.category === category),
        wallets,
        rates
      ),
    }))
    .filter(({ total }) => total > 0)
    .sort((a, b) => b.total - a.total);

export const groupByDay = (
  transactions: Transaction[],
  wallets: Wallet[],
  rates: ExchangeRates
): DayGroup[] => {
  const groups = new Map<string, Transaction[]>();
  transactions.forEach((transaction) => {
    const day = transaction.at.slice(0, 10);
    const bucket = groups.get(day);
    if (bucket) bucket.push(transaction);
    else groups.set(day, [transaction]);
  });

  return [...groups.entries()].map(([day, dayTransactions]) => ({
    day,
    transactions: dayTransactions,
    income: sumUAH(
      dayTransactions.filter((transaction) => transaction.amount >= 0),
      wallets,
      rates
    ),
    expenses: sumUAH(
      dayTransactions.filter((transaction) => transaction.amount < 0),
      wallets,
      rates
    ),
  }));
};

// Earliest day a history period still includes ('' = everything).
export const periodStart = (
  period: HistoryPeriodValue,
  today: Date = new Date()
): string | undefined => {
  if (period === HistoryPeriod.All) return undefined;
  const days =
    period === HistoryPeriod.Week
      ? 7
      : period === HistoryPeriod.Month
        ? 30
        : period === HistoryPeriod.Quarter
          ? 91
          : 365;
  return toDateString(addDays(today, -days));
};

// Case-insensitive match over the note and the translated category label.
export const matchesQuery = (
  transaction: Transaction,
  query: string,
  label: (category: string) => string
): boolean => {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return (
    (transaction.note ?? '').toLowerCase().includes(needle) ||
    label(transaction.category).toLowerCase().includes(needle) ||
    String(Math.abs(transaction.amount)).includes(needle)
  );
};

export const sortByAtDesc = (transactions: Transaction[]): Transaction[] =>
  [...transactions].sort((a, b) => b.at.localeCompare(a.at));

// #endregion
