import type { BudgetPlanItem, Transaction, Wallet } from '@/types';
import { toUAH, formatUAH, type ExchangeRates } from './store/useBudgetStore';
import { useBudgetCategoryStore } from './store/useBudgetCategoryStore';
import { toDateString, addDays } from '@/modules/tasks/dateUtils';
import {
  ADJUSTMENT_CATEGORY,
  BALANCE_EPSILON,
  CATEGORY_EMOJI,
  CUSTOM_CATEGORY_PREFIX,
  EXPENSE_CATEGORIES,
  FALLBACK_EMOJI,
  INCOME_CATEGORIES,
  INVESTMENT_CATEGORY,
  TRANSFER_CATEGORY,
  UNKNOWN_CATEGORY_KEY,
} from './types';
import { HistoryPeriod, MonthPhase, TransactionKind } from './types';
import type {
  AnyCategory,
  BudgetCategory,
  CategoryTotal,
  CustomCategoryId,
  DayGroup,
  HistoryPeriod as HistoryPeriodValue,
  MonthPhase as MonthPhaseValue,
  PlanGroupTotals,
  PlanReport,
  PlanRow,
  TransactionKind as TransactionKindValue,
} from './types';

// #region Internal helpers

const DEFAULT_CURRENCY = 'UAH';

const MONTH_ID_PATTERN = /^\d{4}-\d{2}$/;

const currencyOf = (wallets: Wallet[], walletId: string) =>
  wallets.find((wallet) => wallet.id === walletId)?.currency ?? DEFAULT_CURRENCY;

const customCategories = () => useBudgetCategoryStore.getState().categories;

const customOf = (category: string) => customCategories().find((item) => item.id === category);

const customIds = (kind: TransactionKindValue, includeArchived: boolean): CustomCategoryId[] =>
  customCategories()
    .filter((item) => item.kind === kind && (includeArchived || !item.archived))
    .map((item) => item.id as CustomCategoryId);

const builtInCategories = (income: boolean): readonly BudgetCategory[] =>
  income ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

const kindOf = (income: boolean): TransactionKindValue =>
  income ? TransactionKind.Income : TransactionKind.Expense;

const addTo = (totals: Map<string, number>, category: string, amount: number) =>
  totals.set(category, (totals.get(category) ?? 0) + amount);

// Local month, not `at.slice(0, 7)`: `at` may be UTC — see docs/dev/budget-plan.md.
const collectFacts = (
  transactions: Transaction[],
  wallets: Wallet[],
  rates: ExchangeRates,
  month: string
) => {
  const walletById = new Map(wallets.map((wallet) => [wallet.id, wallet]));
  const income = new Map<string, number>();
  const expense = new Map<string, number>();
  let intoCold = 0;

  transactions.forEach((transaction) => {
    if (monthId(new Date(transaction.at)) !== month) return;
    const wallet = walletById.get(transaction.walletId);
    const amount = toUAH(transaction.amount, wallet?.currency ?? DEFAULT_CURRENCY, rates);
    if (transaction.category === TRANSFER_CATEGORY) {
      if (wallet && (!wallet.isHotMoney || wallet.isSavings)) intoCold += amount;
      return;
    }
    if (transaction.category === ADJUSTMENT_CATEGORY) return;
    addTo(amount >= 0 ? income : expense, transaction.category, Math.abs(amount));
  });

  if (intoCold > 0) addTo(expense, INVESTMENT_CATEGORY, intoCold);
  return { income, expense };
};

const buildRows = (
  kind: TransactionKindValue,
  order: readonly string[],
  planned: Map<string, number>,
  facts: Map<string, number>
): PlanRow[] => {
  const categories = [...order, ...[...facts.keys()].filter((key) => !order.includes(key))];
  const rows = categories
    .filter((category) => planned.has(category) || (facts.get(category) ?? 0) >= BALANCE_EPSILON)
    .map((category) => {
      const plannedAmount = planned.get(category) ?? 0;
      const actual = facts.get(category) ?? 0;
      return {
        category,
        kind,
        planned: plannedAmount,
        actual,
        delta: kind === TransactionKind.Income ? actual - plannedAmount : plannedAmount - actual,
        isPlanned: planned.has(category),
      };
    });
  return [...rows.filter((row) => row.isPlanned), ...rows.filter((row) => !row.isPlanned)];
};

const groupTotals = (rows: PlanRow[]): PlanGroupTotals => ({
  planned: rows.reduce((sum, row) => sum + row.planned, 0),
  actual: rows.reduce((sum, row) => sum + row.actual, 0),
});

const forecastOf = (row: PlanRow): number =>
  row.kind === TransactionKind.Income ? Math.max(0, row.delta) : Math.min(0, row.delta);

// #endregion

// #region Public API

export const moneyUAH = (amount: number): string => formatUAH(Math.round(amount * 100) / 100);

export const categoryEmoji = (category: string): string =>
  customOf(category)?.emoji ?? CATEGORY_EMOJI[category] ?? FALLBACK_EMOJI;

export const categoryLabel = (category: string, t: (key: string) => string): string => {
  if (!category.startsWith(CUSTOM_CATEGORY_PREFIX)) return t(category);
  return customOf(category)?.name ?? t(UNKNOWN_CATEGORY_KEY);
};

export const isArchivedCategory = (category: string): boolean => !!customOf(category)?.archived;

export const isIncomeCategory = (category: string): boolean =>
  (INCOME_CATEGORIES as readonly string[]).includes(category) ||
  customOf(category)?.kind === TransactionKind.Income;

export const isCategoryNameTaken = (
  name: string,
  kind: TransactionKindValue,
  t: (key: string) => string,
  exceptId?: string
): boolean => {
  const needle = name.trim().toLowerCase();
  return categoriesFor(kind === TransactionKind.Income).some(
    (category) => category !== exceptId && categoryLabel(category, t).toLowerCase() === needle
  );
};

export const firstEmoji = (value: string): string => {
  const [first] = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value.trim());
  return first?.segment ?? '';
};

export const isTransfer = (transaction: Transaction): boolean =>
  transaction.category === TRANSFER_CATEGORY;

// What a picker offers: archived categories are hidden.
export const categoriesFor = (income: boolean): readonly BudgetCategory[] => [
  ...builtInCategories(income),
  ...customIds(kindOf(income), false),
];

// Everything that can still appear on past transactions.
export const knownCategories = (income: boolean): readonly BudgetCategory[] => [
  ...builtInCategories(income),
  ...customIds(kindOf(income), true),
];

// Everything the history filter can select, system categories included —
// transfers and corrections are visible there, so they must be filterable.
export const allCategories = (): readonly AnyCategory[] => [
  ...knownCategories(true),
  ...knownCategories(false),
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
    categoryLabel(transaction.category, label).toLowerCase().includes(needle) ||
    String(Math.abs(transaction.amount)).includes(needle)
  );
};

export const monthId = (date: Date = new Date()): string => toDateString(date).slice(0, 7);

export const isMonthId = (value: unknown): boolean =>
  typeof value === 'string' && MONTH_ID_PATTERN.test(value);

export const shiftMonth = (month: string, by: number): string => {
  const [year, monthNumber] = month.split('-').map(Number);
  return monthId(new Date(year, monthNumber - 1 + by, 1));
};

export const monthIndex = (month: string): number => Number(month.slice(5, 7)) - 1;

export const monthPhase = (month: string, current: string = monthId()): MonthPhaseValue =>
  month < current ? MonthPhase.Past : month === current ? MonthPhase.Current : MonthPhase.Future;

export const planItemId = (month: string, category: string): string => `${month}:${category}`;

export const isSavingsCategory = (category: string): boolean => category === INVESTMENT_CATEGORY;

export const buildPlanReport = (
  items: BudgetPlanItem[],
  transactions: Transaction[],
  wallets: Wallet[],
  rates: ExchangeRates,
  month: string
): PlanReport => {
  const plannedIncome = new Map<string, number>();
  const plannedExpense = new Map<string, number>();
  items
    .filter((item) => item.month === month)
    .forEach((item) =>
      (isIncomeCategory(item.category) ? plannedIncome : plannedExpense).set(item.category, item.planned)
    );

  const facts = collectFacts(transactions, wallets, rates, month);
  const income = buildRows(TransactionKind.Income, knownCategories(true), plannedIncome, facts.income);
  const outgoing = buildRows(TransactionKind.Expense, knownCategories(false), plannedExpense, facts.expense);
  const expense = outgoing.filter((row) => !isSavingsCategory(row.category));
  const savings = outgoing.filter((row) => isSavingsCategory(row.category));
  const incomeTotals = groupTotals(income);
  const expenseTotals = groupTotals(expense);
  const savingsTotals = groupTotals(savings);
  const rows = [...income, ...outgoing];

  return {
    income,
    expense,
    savings,
    incomeTotals,
    expenseTotals,
    savingsTotals,
    plannedFree: incomeTotals.planned - expenseTotals.planned - savingsTotals.planned,
    actualFree: incomeTotals.actual - expenseTotals.actual - savingsTotals.actual,
    delta: rows.reduce((sum, row) => sum + row.delta, 0),
    forecastDelta: rows.reduce((sum, row) => sum + forecastOf(row), 0),
  };
};

export const sortByAtDesc = (transactions: Transaction[]): Transaction[] =>
  [...transactions].sort((a, b) => b.at.localeCompare(a.at));

// #endregion
