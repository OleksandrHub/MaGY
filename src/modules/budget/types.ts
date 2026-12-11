import type { Currency, TaxEntry, Transaction, Wallet } from '@/types';
import type { ExchangeRates } from './store/useBudgetStore';
import type { PeriodReport, TaxConfig, TaxPartKind } from './store/useTaxStore';

// #region Types

export type TransactionKind = (typeof TransactionKind)[keyof typeof TransactionKind];

export type AmountMode = (typeof AmountMode)[keyof typeof AmountMode];

export type HistoryPeriod = (typeof HistoryPeriod)[keyof typeof HistoryPeriod];

export type RecapScope = (typeof RecapScope)[keyof typeof RecapScope];

export type BudgetTab = (typeof BudgetTab)[keyof typeof BudgetTab];

export type MonthPhase = (typeof MonthPhase)[keyof typeof MonthPhase];

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type CustomCategoryId = `custom:${string}`;

export type BudgetCategory = IncomeCategory | ExpenseCategory | CustomCategoryId;

// Categories the app books itself (transfer, reconciliation) — valid on a
// transaction, but never offered in the category picker.
export type SystemCategory = typeof TRANSFER_CATEGORY | typeof ADJUSTMENT_CATEGORY;

export type AnyCategory = BudgetCategory | SystemCategory;

export interface WalletUpdates {
  name?: string;
  currency?: Currency;
  currentBalance?: number;
  isHotMoney?: boolean;
  isSavings?: boolean;
  startOfMonthBalance?: number;
}

export interface TransactionUpdates {
  amount?: number;
  category?: BudgetCategory;
  note?: string;
  at?: string;
}

export interface CategoryTotal {
  category: BudgetCategory;
  total: number;
}

export interface DayGroup {
  day: string;
  transactions: Transaction[];
  income: number;
  expenses: number;
}

export interface PlanRow {
  category: string;
  kind: TransactionKind;
  planned: number;
  actual: number;
  // Positive = better than planned, for income and expenses alike.
  delta: number;
  isPlanned: boolean;
}

export interface PlanGroupTotals {
  planned: number;
  actual: number;
}

export interface PlanReport {
  income: PlanRow[];
  expense: PlanRow[];
  savings: PlanRow[];
  incomeTotals: PlanGroupTotals;
  expenseTotals: PlanGroupTotals;
  savingsTotals: PlanGroupTotals;
  plannedFree: number;
  actualFree: number;
  // Final deviation, as if the month were already over.
  delta: number;
  // Current-month deviation: unspent budget and awaited income don't count yet.
  forecastDelta: number;
}

// #endregion

// #region Props

export interface TransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultWalletId?: string;
  defaultIncome?: boolean;
  transaction?: Transaction;
}

export interface TransferModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface ReconcileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface WalletCardProps {
  wallet: Wallet;
  transactions: Transaction[];
  rates: ExchangeRates;
  onEdit: (walletId: string) => void;
  onDelete: (wallet: Wallet) => void;
  onAddTransaction: (walletId: string, income: boolean) => void;
}

export interface CategoryListProps {
  totals: CategoryTotal[];
  emptyLabel: string;
}

export interface TransactionRowProps {
  transaction: Transaction;
  wallet?: Wallet;
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
}

export interface HistoryListProps {
  transactions: Transaction[];
  wallets: Wallet[];
  rates: ExchangeRates;
  walletFilter: string;
  categoryFilter: string;
  periodFilter: HistoryPeriod;
  query: string;
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
  onResetFilters: () => void;
}

export interface HistoryFiltersProps {
  wallets: Wallet[];
  walletFilter: string;
  categoryFilter: string;
  periodFilter: HistoryPeriod;
  query: string;
  onWalletChange: (walletId: string) => void;
  onCategoryChange: (category: string) => void;
  onPeriodChange: (period: HistoryPeriod) => void;
  onQueryChange: (query: string) => void;
}

export interface PeriodEntriesProps {
  entries: TaxEntry[];
  onEdit: (entry: TaxEntry) => void;
  onDelete: (id: string) => void;
}

export interface TotalsRowProps {
  total: number;
  hot: number;
  cold: number;
  available: number;
  taxReserve: number;
  reserveFromCold: boolean;
}

export interface TaxSettingsCardProps {
  config: TaxConfig;
  onChange: (config: TaxConfig) => void;
}

export interface TaxLedgerCardProps {
  reports: PeriodReport[];
  entries: TaxEntry[];
  onAddEntry: () => void;
  onEditEntry: (entry: TaxEntry) => void;
  onDeleteEntry: (id: string) => void;
  onMarkPaid: (report: PeriodReport, kind: TaxPartKind) => void;
  onReopen: (report: PeriodReport, kind: TaxPartKind) => void;
}

export interface CategoriesModalProps {
  onClose: () => void;
  defaultKind?: TransactionKind;
}

export interface PlanTabProps {
  onManageCategories: (kind: TransactionKind) => void;
}

export interface PlanSummaryProps {
  report: PlanReport;
  phase: MonthPhase;
}

export interface PlanGroupProps {
  kind: TransactionKind;
  titleKey: string;
  emptyKey: string;
  acceptsCategory: (category: string) => boolean;
  month: string;
  phase: MonthPhase;
  rows: PlanRow[];
  totals: PlanGroupTotals;
  onManageCategories: (kind: TransactionKind) => void;
}

export interface PlanLineRowProps {
  row: PlanRow;
  month: string;
  phase: MonthPhase;
}

export interface OverviewTabProps {
  onEditWallet: (walletId?: string) => void;
  onDeleteWallet: (wallet: Wallet) => void;
  onAddTransaction: (walletId: string | undefined, income: boolean) => void;
  onEditTransaction: (transaction: Transaction) => void;
}

export interface HistoryTabProps {
  onEditTransaction: (transaction: Transaction) => void;
}

export interface DeleteWalletDialogProps {
  wallet?: Wallet;
  transactionCount: number;
  onConfirm: () => void;
  onCancel: () => void;
}

// #endregion

// #region Constants

export const TransactionKind = {
  Income: 'income',
  Expense: 'expense',
} as const;

export const AmountMode = {
  Amount: 'amount',
  Balance: 'balance',
} as const;

export const BALANCE_EPSILON = 0.005;

export const BudgetTab = {
  Plan: 'plan',
  Overview: 'overview',
  History: 'history',
  Taxes: 'taxes',
} as const;

export const MonthPhase = {
  Past: 'past',
  Current: 'current',
  Future: 'future',
} as const;

export const BUDGET_TAB_LABEL_KEYS: Record<BudgetTab, string> = {
  plan: 'finance.tabs.plan',
  overview: 'finance.tabs.overview',
  history: 'finance.tabs.history',
  taxes: 'finance.tabs.taxes',
};

// Range the «this week» summary cards cover.
export const RecapScope = {
  Week: 'week',
  Month: 'month',
} as const;

// History date ranges, relative to today ('' = no limit).
export const HistoryPeriod = {
  All: '',
  Week: 'week',
  Month: 'month',
  Quarter: 'quarter',
  Year: 'year',
} as const;

export const HISTORY_PERIOD_KEYS: Record<HistoryPeriod, string> = {
  '': 'finance.history.periodAll',
  week: 'finance.history.periodWeek',
  month: 'finance.history.periodMonth',
  quarter: 'finance.history.periodQuarter',
  year: 'finance.history.periodYear',
};

export const INCOME_CATEGORIES = [
  'finance.income.salary',
  'finance.income.freelance',
  'finance.income.investment',
  'finance.income.gift',
  'finance.income.refund',
  'finance.income.other',
] as const;

export const EXPENSE_CATEGORIES = [
  'finance.category.food',
  'finance.category.coffee',
  'finance.category.transport',
  'finance.category.tech',
  'finance.category.entertainment',
  'finance.category.health',
  'finance.category.taxes',
  'finance.category.housing',
  'finance.category.investment',
  'finance.category.other',
] as const;

export const DEFAULT_INCOME_CATEGORY: IncomeCategory = 'finance.income.other';

export const DEFAULT_EXPENSE_CATEGORY: ExpenseCategory = 'finance.category.other';

export const CATEGORY_EMOJI: Record<string, string> = {
  'finance.category.food': '🍔',
  'finance.category.coffee': '☕',
  'finance.category.transport': '🚌',
  'finance.category.tech': '💻',
  'finance.category.entertainment': '🎬',
  'finance.category.health': '💊',
  'finance.category.taxes': '🧾',
  'finance.category.housing': '🏠',
  'finance.category.investment': '🏦',
  'finance.category.other': '📦',
  'finance.income.salary': '💼',
  'finance.income.freelance': '💻',
  'finance.income.investment': '📈',
  'finance.income.gift': '🎁',
  'finance.income.refund': '🔄',
  'finance.income.other': '📦',
  'finance.transfer': '🔁',
  'finance.adjustment': '⚖️',
};

export const FALLBACK_EMOJI = '📦';

export const CUSTOM_CATEGORY_PREFIX = 'custom:';

export const DEFAULT_CUSTOM_EMOJI = '🏷️';

export const CATEGORY_NAME_MAX_LENGTH = 40;

// Dropdown entry that opens the category manager instead of adding a line.
export const NEW_CATEGORY_OPTION = '__new-category';

export const UNKNOWN_CATEGORY_KEY = 'finance.category.unknown';

export const TRANSFER_CATEGORY = 'finance.transfer';

// Plan line that also collects net transfers into cold wallets — see docs/dev/budget-plan.md.
export const INVESTMENT_CATEGORY = 'finance.category.investment';

// Balance correction produced by reconciling a wallet against the bank.
// Unlike a transfer it is real income/expense, so reports still count it.
export const ADJUSTMENT_CATEGORY = 'finance.adjustment';

export const QUARTER_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Q1',
  2: 'Q2',
  3: 'Q3',
  4: 'Q4',
};

export const MONTH_KEYS = [
  'month.jan',
  'month.feb',
  'month.mar',
  'month.apr',
  'month.may',
  'month.jun',
  'month.jul',
  'month.aug',
  'month.sep',
  'month.oct',
  'month.nov',
  'month.dec',
];

export const RATE_CURRENCIES = ['USD', 'EUR'] as const;

export const TAX_PERIODS = ['MONTHLY', 'QUARTERLY'] as const;

export const RESERVE_SOURCES = ['HOT', 'COLD'] as const;

export const CARD_CLASS = 'bg-magy-surface border-magy-border text-magy-text';

export const SURFACE_ROW_CLASS = 'rounded-lg border border-magy-border bg-magy-surface-2 p-3';

export const SELECT_CLASS =
  'w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text';

export const FILTER_SELECT_CLASS =
  'bg-magy-surface-2 border border-magy-border rounded-md p-1.5 text-xs text-magy-text';

export const INPUT_CLASS = 'bg-magy-surface-2 border-magy-border text-magy-text';

export const FLUID_GRID_CLASS =
  'grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))]';

export const WALLET_PAGE_SIZE = 5;

export const HISTORY_PAGE_SIZE = 10;

export const ENTRIES_PAGE_SIZE = 5;

export const WALLET_PREVIEW_COUNT = 4;

export const WEEK_PREVIEW_COUNT = 12;

export const ALL_FILTER = '';

// #endregion
