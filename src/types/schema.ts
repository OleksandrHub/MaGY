/**
 * MaGY — unified TypeScript schema.
 *
 * Single entry point for every data type in the app. Existing domains (tasks,
 * projects) are re-exported from their canonical files to avoid duplication;
 * new modules (Notes, Goals, Budget, Taxes, Community, Support, Blog) define
 * their types here per the specifications in docs/specs/.
 */

/* --- Domain: Tasks (canonical types from src/modules/tasks/types.ts) --- */
export type {
  Task,
  TaskStatus,
  TaskType,
  TaskPriority,
  HabitRule,
  HabitFormulaType,
  Subtask,
  TimeLogEntry,
} from '@/modules/tasks/types';

/* --- Domain: Projects (canonical types from src/modules/projects/types.ts) --- */
export type { Project, ProjectColor } from '@/modules/projects/types';

/* --- Modules (enable/disable config) --- */
export type { ModuleConfig, ModuleKey } from './modules';

/* ====================================================================
 * Module 4: Task time tracking — spec: module-4-time-tracking-budget.md
 * (TimeLogEntry is defined in src/modules/tasks/types.ts, re-exported above)
 * ==================================================================== */

/* ====================================================================
 * Module 6: Notes — spec: module-6-notes.md
 * ==================================================================== */

export type NoteColor = 'default' | 'lime' | 'violet' | 'teal' | 'warning';

/** Keep-style note with Markdown and an optional project/task binding. */
export interface Note {
  id: string;
  title?: string;
  contentMd: string;
  color?: NoteColor;
  pinned?: boolean;
  projectId?: string;
  taskId?: string;
  createdAt: string;
  updatedAt: string;
}

/* ====================================================================
 * Module 7: Goals — spec: module-7-goals.md
 * ==================================================================== */

export type GoalPeriod = 'YEAR' | 'QUARTER' | 'MONTH';

/** Long-term goal decomposed into projects (progress is derived from them). */
export interface Goal {
  id: string;
  title: string;
  period: GoalPeriod;
  /** ISO date YYYY-MM-DD — the goal deadline. */
  targetDate?: string;
  projectIds: string[];
  createdAt: string;
}

/* ====================================================================
 * Module 9: Budget & Finance — spec: module-9-budget-finance.md
 * ==================================================================== */

export type Currency = 'UAH' | 'USD' | 'EUR';

/** Wallet: hot (spendable now) or cold (savings/investments) money. */
export interface Wallet {
  id: string;
  name: string;
  currency: Currency;
  /** Balance on the 1st of the month (for balance reconciliation). */
  startOfMonthBalance: number;
  currentBalance: number;
  /** true = Hot money (available now), false = Cold money. */
  isHotMoney: boolean;
}

/** A single income/expense transaction, grouped by week and category. */
export interface Transaction {
  id: string;
  walletId: string;
  amount: number;
  category: string; // Food, Coffee, Transport, Tech, Taxes...
  at: string;
  note?: string;
}

/* ====================================================================
 * Tax Ledger — spec: module-9-tax-ledger.md
 * ==================================================================== */

export type TaxType = 'PERCENTAGE' | 'FIXED' | 'CUSTOM';
export type QuarterStatus = 'ACCUMULATING' | 'DUE' | 'PAID';

/** Payment period of a tax entry: monthly or quarterly. */
export type TaxPeriod = 'MONTHLY' | 'QUARTERLY';

/** A single tax ledger entry (income → calculated tax). */
export interface TaxEntry {
  id: string;
  userId: string;
  date: string;
  incomeAmount: number;
  taxPercentage?: number; // e.g. 5 (single tax, percent of income)
  fixedTaxAmount?: number; // e.g. the unified social contribution (flat)
  customTaxAmount?: number; // additional tax on the same income
  /** How the custom tax is calculated: percent of income or flat amount. */
  customTaxType?: 'PERCENT' | 'FIXED';
  calculatedTax: number;
  note?: string;
  quarter: 1 | 2 | 3 | 4;
  year: number;
  /** How this entry is paid off: monthly (own day) or quarterly. */
  period: TaxPeriod;
  /** When this entry was settled (marks the whole period as paid). */
  paidAt?: string;
}

/** Quarterly report: accumulated tax due over 3 months. */
export interface QuarterlyTaxReport {
  year: number;
  quarter: 1 | 2 | 3 | 4;
  totalIncome: number;
  totalTaxDue: number;
  /** e.g. the 20th of the following month. */
  dueDate: string;
  status: QuarterStatus;
  paidAt?: string;
  receiptUrl?: string;
}

/* ====================================================================
 * Module 10: Blog & Guides — spec: module-10-blog-guides.md
 * ==================================================================== */

/** Knowledge-base article (static Markdown content). */
export interface Article {
  id: string;
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  contentMd: string;
  createdAt: string;
}

/* ====================================================================
 * Module 11: Community — spec: module-11-community.md
 * ==================================================================== */

export type FriendRequestStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';

/** Friend request between two users. */
export interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: FriendRequestStatus;
  at: string;
}

/** Public profile document stored under `users/{uid}` (Firestore). */
export interface UserProfile {
  /** Primary email (first in the emails list). */
  email: string;
  /** Every email that resolves to this profile (searchable aliases). */
  emails: string[];
  /** Unique public handle, e.g. "OleksandrHub" — claimed by its owner. */
  username: string;
  /** Legacy display name (kept for backwards compatibility). */
  displayName?: string;
  /** Emoji shown as the avatar. */
  avatarEmoji: string;
  /** Avatar accent color (palette key or hex). */
  avatarColor: string;
  /** Private accounts only accept requests from starred users. */
  private: boolean;
  /** Uids whose friend requests are allowed despite a private account. */
  stars: string[];
  /** Denormalized friend count, maintained by the profile owner. */
  friendCount: number;
  createdAt: string;
}

export type SharePermission = 'VIEW' | 'EDIT';

/** Sharing a project or task with a friend. */
export interface Share {
  id: string;
  ownerId: string;
  sharedWithId: string;
  entityType: 'PROJECT' | 'TASK';
  entityId: string;
  permission: SharePermission;
  /** ISO timestamp of the share. */
  at: string;
}

/* ====================================================================
 * Module 12: Support & Suggestions — spec: module-12-support.md
 * ==================================================================== */

export type SuggestionType = 'IDEA' | 'BUG' | 'IMPROVEMENT';
export type SuggestionStatus = 'NEW' | 'REVIEWED' | 'PLANNED' | 'DONE' | 'DECLINED';

/** A user suggestion or idea for improving the modules. */
export interface Suggestion {
  id: string;
  userId: string;
  module: string; // ModuleKey-compatible string
  type: SuggestionType;
  title: string;
  description: string;
  status: SuggestionStatus;
  createdAt: string;
  updatedAt: string;
}
