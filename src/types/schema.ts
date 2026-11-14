// MaGY — unified TypeScript schema.
//
// Single entry point for every data type in the app. Existing domains (tasks,
// projects) are re-exported from their canonical files to avoid duplication;
// new modules (Notes, Goals, Budget, Taxes, Community, Support, Blog) define
// their types here per the specifications in docs/specs/.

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

export type NoteColor = (typeof NoteColor)[keyof typeof NoteColor];

export const NoteColor = {
  Default: 'default',
  Lime: 'lime',
  Violet: 'violet',
  Teal: 'teal',
  Amber: 'warning',
  Rose: 'rose',
} as const;

// Keep-style note with Markdown and an optional project/task binding.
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

export interface GoalMilestone {
  id: string;
  title: string;
  isCompleted: boolean;
  targetDate?: string;
  completedAt?: string;
  order: number;
}

export interface Goal {
  id: string;
  title: string;
  period: GoalPeriod;
  targetDate?: string;
  projectIds: string[];
  milestones?: GoalMilestone[];
  why?: string;
  createdAt: string;
}

/* ====================================================================
 * Module 9: Budget & Finance — spec: module-9-budget-finance.md
 * ==================================================================== */

export type Currency = 'UAH' | 'USD' | 'EUR';

// Wallet: hot (spendable now) or cold (savings/investments) money.
export interface Wallet {
  id: string;
  name: string;
  currency: Currency;
  // Balance on the 1st of the month (for balance reconciliation).
  startOfMonthBalance: number;
  currentBalance: number;
  // true = Hot money (available now), false = Cold money.
  isHotMoney: boolean;
  // A hot wallet whose incoming transfers still count toward the plan's savings line.
  isSavings?: boolean;
}

// A single income/expense transaction, grouped by week and category.
export interface Transaction {
  id: string;
  walletId: string;
  amount: number;
  category: string; // Food, Coffee, Transport, Tech, Taxes...
  at: string;
  note?: string;
}

// A category the user created. Deleting archives it, so history keeps its label.
export interface BudgetCustomCategory {
  id: string; // custom:<uuid>
  name: string;
  emoji: string;
  kind: 'income' | 'expense';
  archived?: boolean;
}

// One planned line of a month's budget, always in UAH.
export interface BudgetPlanItem {
  // `${month}:${category}` — a month holds at most one line per category.
  id: string;
  month: string; // YYYY-MM
  category: string;
  planned: number;
}

/* ====================================================================
 * Tax Ledger — spec: module-9-tax-ledger.md
 * ==================================================================== */

export type TaxType = 'PERCENTAGE' | 'FIXED' | 'CUSTOM';
export type QuarterStatus = 'ACCUMULATING' | 'DUE' | 'PAID';

// Payment period of a tax entry: monthly or quarterly.
export type TaxPeriod = 'MONTHLY' | 'QUARTERLY';

// One tax of an entry: percentage (ЄП), fixed contribution (ЄСВ), custom (ВС).
export type TaxPartKind = 'percent' | 'fixed' | 'custom';

// A single tax ledger entry (income → calculated tax).
export interface TaxEntry {
  id: string;
  userId: string;
  date: string;
  incomeAmount: number;
  taxPercentage?: number; // e.g. 5 (single tax, percent of income)
  fixedTaxAmount?: number; // e.g. the unified social contribution (flat)
  customTaxAmount?: number; // additional tax on the same income
  // How the custom tax is calculated: percent of income or flat amount.
  customTaxType?: 'PERCENT' | 'FIXED';
  calculatedTax: number;
  note?: string;
  quarter: 1 | 2 | 3 | 4;
  year: number;
  // How this entry is paid off: monthly (own day) or quarterly.
  period: TaxPeriod;
  // When this entry was settled (marks the whole period as paid).
  paidAt?: string;
  // When the percentage tax part (ЄП) was paid — tracked separately.
  paidPercentAt?: string;
  // When the fixed contribution part (ЄСВ) was paid — tracked separately.
  paidFixedAt?: string;
  // When the custom tax part (ВС) was paid — tracked separately.
  paidCustomAt?: string;
}

// Quarterly report: accumulated tax due over 3 months.
export interface QuarterlyTaxReport {
  year: number;
  quarter: 1 | 2 | 3 | 4;
  totalIncome: number;
  totalTaxDue: number;
  // e.g. the 20th of the following month.
  dueDate: string;
  status: QuarterStatus;
  paidAt?: string;
  receiptUrl?: string;
}

/* ====================================================================
 * Module 10: Blog & Guides — spec: module-10-blog-guides.md
 * ==================================================================== */

// Knowledge-base article (static Markdown content).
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

export type FriendRequestStatus =
  (typeof FriendRequestStatus)[keyof typeof FriendRequestStatus];

export const FriendRequestStatus = {
  Pending: 'PENDING',
  Accepted: 'ACCEPTED',
  Declined: 'DECLINED',
} as const;

// Friend request between two users.
export interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: FriendRequestStatus;
  at: string;
}

// Public profile document stored under `users/{uid}` (Firestore).
export interface UserProfile {
  // Primary email (first in the emails list).
  email: string;
  // Every email that resolves to this profile (searchable aliases).
  emails: string[];
  // Unique public handle, e.g. "OleksandrHub" — claimed by its owner.
  username: string;
  // Legacy display name (kept for backwards compatibility).
  displayName?: string;
  // Emoji shown as the avatar.
  avatarEmoji: string;
  // Avatar accent color (palette key or hex).
  avatarColor: string;
  // Private accounts only accept requests from starred users.
  private: boolean;
  // Uids whose friend requests are allowed despite a private account.
  stars: string[];
  // Denormalized friend count, maintained by the profile owner.
  friendCount: number;
  // ISO timestamp of the last heartbeat — drives the online presence dot.
  onlineAt?: string;
  createdAt: string;
}

export type SharePermission = (typeof SharePermission)[keyof typeof SharePermission];

export const SharePermission = {
  View: 'VIEW',
  Edit: 'EDIT',
} as const;

// Any shareable entity type (Projects, Tasks, Notes, Goals).
export type ShareEntityType = (typeof ShareEntityType)[keyof typeof ShareEntityType];

export const ShareEntityType = {
  Project: 'PROJECT',
  Task: 'TASK',
  Note: 'NOTE',
  Goal: 'GOAL',
} as const;

// Sharing any entity (project, task, note, goal) with a friend.
// The denormalized `entityTitle`/`entityContent` snapshot lets the receiver
// preview what was shared without a cross-document read.
export interface Share {
  id: string;
  ownerId: string;
  sharedWithId: string;
  entityType: ShareEntityType;
  entityId: string;
  permission: SharePermission;
  // Denormalized title of the shared entity (for the receiver's preview).
  entityTitle: string;
  // Emoji of the shared entity (project icon / task type icon).
  entityEmoji?: string;
  // Denormalized content snapshot (note markdown / task description).
  entityContent?: string;
  // ISO timestamp of the share.
  at: string;
}

/* ====================================================================
 * Team Collaboration (Module 2+) — roles, assignees, activity feed
 * spec: module-2-projects-team.md
 * ==================================================================== */

// Access level of a team member on a shared project.
export type TeamRole = 'OWNER' | 'MEMBER' | 'VIEWER';

// A shared (team) project document stored at teamProjects/{projectId}.
export interface TeamProject {
  // Local project id it mirrors (same id as the Dexie project).
  id: string;
  ownerId: string;
  name: string;
  emoji: string;
  color: string;
  deadline?: string;
  // Everyone with access (owner included) — used by rules and queries.
  memberUids: string[];
  // uid → role map (rules + UI badges). Several members may hold OWNER.
  roles: Record<string, TeamRole>;
  updatedAt: string;
}

// One row of the project activity feed (activity/{projectId}/{id}).
export interface ActivityEntry {
  id: string;
  projectId: string;
  actorUid: string;
  actorName: string;
  actorEmoji: string;
  // Machine-readable action key: TASK_COMPLETED, TASK_CREATED, MEMBER_ADDED...
  action: string;
  // Human-friendly entity the action touched (task/project/member name).
  entityName: string;
  // ISO timestamp.
  at: string;
  // Who may read this entry (mirror of the project memberUids).
  memberUids: string[];
}

/* ====================================================================
 * Module 12: Support & Suggestions — spec: module-12-support.md
 * ==================================================================== */

export type SuggestionType = 'IDEA' | 'BUG' | 'IMPROVEMENT';
export type SuggestionStatus = 'NEW' | 'REVIEWED' | 'PLANNED' | 'DONE' | 'DECLINED';

// A user suggestion or idea for improving the modules.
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

/* ====================================================================
 * Chat & presence (Community DMs + per-project team chat)
 * ==================================================================== */

// A 1-on-1 direct message between two friends (`directMessages/{id}`).
export interface DirectMessage {
  id: string;
  // Exactly the two participants — used by rules and the array-contains query.
  participantUids: string[];
  // Stable pair key (`dm:<min>_<max>`) — threads are queried by it with pagination.
  pairKey: string;
  senderUid: string;
  text: string;
  // ISO timestamp.
  at: string;
  // ISO timestamp of the last edit (shows the «edited» badge).
  editedAt?: string;
  // Uids that have seen this message (read receipts).
  readBy: string[];
}

// Thread preview (`dmThreads/{pairKey}`) — one tiny doc per 1-on-1 pair.
// The peer list subscribes to these instead of the full message history,
// so opening Community costs a handful of reads no matter how long the
// history grows.
export interface DmThread {
  id: string;
  pairKey: string;
  participantUids: string[];
  // Snippet of the newest message (updated on send/edit/delete).
  lastText: string;
  lastAt: string;
  lastSenderUid: string;
  // Unread counters per participant (reset on thread open).
  unread: Record<string, number>;
}

// A message in a shared project's chat (`teamProjects/{projectId}/messages/{id}`).
export interface ProjectMessage {
  id: string;
  projectId: string;
  senderUid: string;
  senderName: string;
  senderEmoji: string;
  text: string;
  // ISO timestamp.
  at: string;
  // ISO timestamp of the last edit (shows the «edited» badge).
  editedAt?: string;
  // Uids that have seen this message (read receipts).
  readBy: string[];
  // Mirror of the project's memberUids — used by rules and queries.
  memberUids: string[];
}

// Ephemeral «user is typing» mark (`chatTyping/{chatKey}_{uid}`).
// chatKey is `dm:<min>_<max>` for DMs or `project:<projectId>` for project chats.
export interface ChatTyping {
  id: string;
  chatKey: string;
  uid: string;
  // ISO timestamp of the last keystroke — marks older than ~6s are ignored.
  at: string;
  // Who may see this mark (DM pair or project members).
  memberUids: string[];
  // Firestore TTL field (configure a TTL policy on it in the console) so stale marks vanish server-side.
  expireAt?: string;
}

// A comment on a task (`taskComments/{id}`), with @username mentions.
export interface TaskComment {
  id: string;
  taskId: string;
  authorUid: string;
  authorName: string;
  text: string;
  // ISO timestamp.
  at: string;
  // ISO timestamp of the last edit (shows the «edited» badge).
  editedAt?: string;
  // Uids mentioned via @username in the text.
  mentions: string[];
  // Who may read this comment (author + friends/members context).
  memberUids: string[];
}
