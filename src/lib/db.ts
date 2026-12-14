import Dexie, { type Table } from 'dexie';
import type { Task } from '@/modules/tasks/types';
import type { Project } from '@/modules/projects/types';
import type { BudgetCustomCategory, BudgetPlanItem, Goal, Note, Transaction, Wallet } from '@/types';
import type { TaxEntry } from '@/types';
import { markLocalChange, settleBaseline } from './syncMarkers';
import { CUSTOMIZATION_STORAGE_KEY } from '@/store/types/customization';
import { SLEEP_STORAGE_KEY } from '@/modules/sleep/types';
import { SCHEDULE_STORAGE_KEY } from '@/modules/schedule/types';
import { NAV_GROUPS_STORAGE_KEY } from '@/components/layout/types';
import { installSyncStamps } from '@/sync/stamps';
import type { Tombstone } from '@/sync/types';

// MaGY local database (Local-First, offline-first).
//
// Entity data lives in real IndexedDB tables with indexes, ready for queries
// and future cross-device sync (see docs/specs/architecture-local-first.md).
// App config (settings, enabled modules, language) stays in localStorage —
// it is tiny and already persisted by Zustand.
// Name of the legacy device-wide database (used before per-account split
// and while signed out). Kept so old installs never lose data — on the
// first login its content is copied into the account's own database.
export const SHARED_DB_NAME = 'magy-db';

// Entity tables a selective reset can clear one by one (`kv` is app-internal
// and goes with a full wipe only).
export type LocalTableName =
  | 'tasks'
  | 'projects'
  | 'notes'
  | 'goals'
  | 'wallets'
  | 'transactions'
  | 'taxEntries'
  | 'budgetPlans'
  | 'budgetCategories';

export const LOCAL_TABLE_NAMES: LocalTableName[] = [
  'tasks',
  'projects',
  'notes',
  'goals',
  'wallets',
  'transactions',
  'taxEntries',
  'budgetPlans',
  'budgetCategories',
];

export class MaGYDatabase extends Dexie {
  // All tasks, indexed by id and by common query fields.
  tasks!: Table<Task, string>;
  // All projects.
  projects!: Table<Project, string>;
  // Key-value store for future small entities (goals, wallets...).
  kv!: Table<{ key: string; value: string }, string>;
  // Keep-style notes (module 6).
  notes!: Table<Note, string>;
  // Long-term goals (module 7).
  goals!: Table<Goal, string>;
  // Budget wallets (module 9).
  wallets!: Table<Wallet, string>;
  // Budget transactions (module 9).
  transactions!: Table<Transaction, string>;
  // Tax ledger entries (module 9, tax ledger).
  taxEntries!: Table<TaxEntry, string>;
  // Monthly budget plan lines (module 9).
  budgetPlans!: Table<BudgetPlanItem, string>;
  // User-created budget categories (module 9).
  budgetCategories!: Table<BudgetCustomCategory, string>;
  tombstones!: Table<Tombstone, string>;

  constructor(name = SHARED_DB_NAME) {
    super(name);
    this.version(1).stores({
      tasks: 'id, projectId, dueDate, type, isCompleted',
      projects: 'id, isArchived',
      kv: 'key',
    });
    this.version(2).stores({
      tasks: 'id, projectId, dueDate, type, isCompleted',
      projects: 'id, isArchived',
      kv: 'key',
      notes: 'id, pinned, projectId, taskId, updatedAt',
    });
    this.version(3).stores({
      tasks: 'id, projectId, dueDate, type, isCompleted',
      projects: 'id, isArchived',
      kv: 'key',
      notes: 'id, pinned, projectId, taskId, updatedAt',
      goals: 'id, period, targetDate',
    });
    this.version(4).stores({
      tasks: 'id, projectId, dueDate, type, isCompleted',
      projects: 'id, isArchived',
      kv: 'key',
      notes: 'id, pinned, projectId, taskId, updatedAt',
      goals: 'id, period, targetDate',
      wallets: 'id, isHotMoney, currency',
      transactions: 'id, walletId, at, category',
      taxEntries: 'id, year, quarter, date',
    });
    this.version(5).stores({
      tasks: 'id, projectId, *projectIds, dueDate, type, isCompleted',
      projects: 'id, isArchived',
      kv: 'key',
      notes: 'id, pinned, projectId, taskId, updatedAt',
      goals: 'id, period, targetDate',
      wallets: 'id, isHotMoney, currency',
      transactions: 'id, walletId, at, category',
      taxEntries: 'id, year, quarter, date',
    });
    this.version(6).stores({
      tasks: 'id, projectId, *projectIds, dueDate, type, isCompleted',
      projects: 'id, isArchived',
      kv: 'key',
      notes: 'id, pinned, projectId, taskId, updatedAt',
      goals: 'id, period, targetDate',
      wallets: 'id, isHotMoney, currency',
      transactions: 'id, walletId, at, category',
      taxEntries: 'id, year, quarter, date',
      budgetPlans: 'id, month',
    });
    this.version(7).stores({
      tasks: 'id, projectId, *projectIds, dueDate, type, isCompleted',
      projects: 'id, isArchived',
      kv: 'key',
      notes: 'id, pinned, projectId, taskId, updatedAt',
      goals: 'id, period, targetDate',
      wallets: 'id, isHotMoney, currency',
      transactions: 'id, walletId, at, category',
      taxEntries: 'id, year, quarter, date',
      budgetPlans: 'id, month',
      budgetCategories: 'id, kind',
    });
    this.version(8).stores({
      tasks: 'id, projectId, *projectIds, dueDate, type, isCompleted',
      projects: 'id, isArchived',
      kv: 'key',
      notes: 'id, pinned, projectId, taskId, updatedAt',
      goals: 'id, period, targetDate',
      wallets: 'id, isHotMoney, currency',
      transactions: 'id, walletId, at, category',
      taxEntries: 'id, year, quarter, date',
      budgetPlans: 'id, month',
      budgetCategories: 'id, kind',
      tombstones: 'key, table',
    });

    // Sync markers — see docs/dev/sync-reminder.md.
    const onWrite = () => markLocalChange(this.name);
    for (const table of [this.tasks, this.projects, this.notes, this.goals, this.wallets, this.transactions, this.taxEntries, this.budgetPlans, this.budgetCategories]) {
      table.hook('creating', onWrite);
      table.hook('updating', (mods) => {
        if (Object.keys(mods).length > 0) onWrite();
      });
      table.hook('deleting', onWrite);
    }
    for (const name of LOCAL_TABLE_NAMES) {
      installSyncStamps(this.table(name), name, (tombstone) => this.tombstones.put(tombstone));
    }
  }
}

// IndexedDB name of an account's private database.
export const dbNameForUser = (uid: string): string =>
  `magy-db-u-${uid.replace(/[^A-Za-z0-9_-]/g, '_')}`;

// localStorage marker: legacy data was already copied into this account.
const migrationMarker = (uid: string): string => `magy-db-migrated-${uid}`;

// The live database handle. Reassigned by openSharedDatabase /
// switchToUserDatabase — every store reads it at call time (`db.tasks…`),
// so no store changes are needed when the account switches.
export let db: MaGYDatabase = new MaGYDatabase(SHARED_DB_NAME);

// Uid whose database is currently open, or null for the shared one.
let dbOwnerUid: string | null = null;

// Uid whose database is currently open (null = shared device database).
export const getDatabaseOwnerUid = (): string | null => dbOwnerUid;

// Opens the shared device database (signed-out state).
export const openSharedDatabase = async (): Promise<void> => {
  if (dbOwnerUid === null && db.name === SHARED_DB_NAME) return;
  db.close();
  dbOwnerUid = null;
  db = new MaGYDatabase(SHARED_DB_NAME);
  await db.open();
};

// Whether the database opened by the last switchToUserDatabase() call was
// empty (no legacy data copied in either) — i.e. this looks like a device
// that has never held this account's data before. Used to offer a restore
// from the cloud snapshot on first login on a new device.
let lastSwitchWasEmpty = false;

// Reads the result of the flag above (see switchToUserDatabase).
export const wasNewEmptyDatabase = (): boolean => lastSwitchWasEmpty;

// Opens the account's private database (creating it on first login) and,
// once per account, copies the legacy shared data into it. Returns true
// when a migration copy happened.
export const switchToUserDatabase = async (uid: string): Promise<boolean> => {
  if (dbOwnerUid === uid) return false;
  // Snapshot the legacy content while the shared DB is still open.
  let legacy: Awaited<ReturnType<typeof loadAllData>> | null = null;
  if (localStorage.getItem(migrationMarker(uid)) !== '1' && dbOwnerUid === null) {
    const data = await loadAllData();
    const total =
      data.tasks.length +
      data.projects.length +
      data.notes.length +
      data.goals.length +
      data.wallets.length +
      data.transactions.length +
      data.taxEntries.length +
      data.budgetPlans.length +
      data.budgetCategories.length;
    if (total > 0) legacy = data;
  }
  db.close();
  dbOwnerUid = uid;
  db = new MaGYDatabase(dbNameForUser(uid));
  await db.open();
  const existing = await db.tasks.count();
  lastSwitchWasEmpty = existing === 0 && !legacy;
  if (legacy) {
    // Copy only into an empty database — never merge over existing data.
    if (existing === 0) {
      await Promise.all([
        db.tasks.bulkPut(legacy.tasks),
        db.projects.bulkPut(legacy.projects),
        db.notes.bulkPut(legacy.notes),
        db.goals.bulkPut(legacy.goals),
        db.wallets.bulkPut(legacy.wallets),
        db.transactions.bulkPut(legacy.transactions),
        db.taxEntries.bulkPut(legacy.taxEntries),
        db.budgetPlans.bulkPut(legacy.budgetPlans),
        db.budgetCategories.bulkPut(legacy.budgetCategories),
      ]);
      try {
        localStorage.setItem(migrationMarker(uid), '1');
      } catch {
        /* marker is best-effort; the empty-check above guards a re-copy */
      }
      return true;
    }
    try {
      localStorage.setItem(migrationMarker(uid), '1');
    } catch {
      /* ignore */
    }
  }
  return false;
};

// Permanently deletes an account's private local database (used when the
// account is removed from the device list). Never touches the shared DB.
// No-op for the currently open database — switch away first.
export const deleteDatabaseForUser = async (uid: string): Promise<void> => {
  if (dbOwnerUid === uid) return;
  await Dexie.delete(dbNameForUser(uid));
  try {
    localStorage.removeItem(migrationMarker(uid));
  } catch {
    /* ignore */
  }
};

// Loads every entity table into one object (used at app startup).
export const loadAllData = async (): Promise<{
  tasks: Task[];
  projects: Project[];
  notes: Note[];
  goals: Goal[];
  wallets: Wallet[];
  transactions: Transaction[];
  taxEntries: TaxEntry[];
  budgetPlans: BudgetPlanItem[];
  budgetCategories: BudgetCustomCategory[];
}> => {
  const [tasks, projects, notes, goals, wallets, transactions, taxEntries, budgetPlans, budgetCategories] = await Promise.all([
    db.tasks.toArray(),
    db.projects.toArray(),
    db.notes.toArray(),
    db.goals.toArray(),
    db.wallets.toArray(),
    db.transactions.toArray(),
    db.taxEntries.toArray(),
    db.budgetPlans.toArray(),
    db.budgetCategories.toArray(),
  ]);
  return { tasks, projects, notes, goals, wallets, transactions, taxEntries, budgetPlans, budgetCategories };
};

// Wipes the named entity tables — the selective reset clears only what the
// user ticked, see docs/dev/selective-reset.md.
export const clearTables = async (names: LocalTableName[]): Promise<void> => {
  await Promise.all(names.map((name) => db[name].clear()));
};

// Wipes all local data (IndexedDB tables). Config in localStorage is untouched.
export const clearDatabase = async (): Promise<void> => {
  await Promise.all([db.kv.clear(), db.tombstones.clear(), clearTables(LOCAL_TABLE_NAMES)]);
};

// Startup writes after a pull are not local edits — see docs/dev/sync-reminder.md.
export const settlePulledBaseline = async (): Promise<void> => {
  await db.transaction('r', LOCAL_TABLE_NAMES.map((name) => db[name]), () => {});
  settleBaseline(db.name);
};

// List of localStorage keys that belong to MaGY app config (for backup).
export const BACKUP_EXTRA_TABLES = [
  'notes',
  'goals',
  'wallets',
  'transactions',
  'taxEntries',
  'budgetPlans',
  'budgetCategories',
] as const;

export type BackupExtraTable = (typeof BACKUP_EXTRA_TABLES)[number];

export const APP_CONFIG_KEYS = [
  'magy-settings-storage',
  'magy-modules-storage',
  'magy-i18n-storage',
  'magy-budget-storage',
  'magy-tax-storage',
  SLEEP_STORAGE_KEY,
  SCHEDULE_STORAGE_KEY,
  NAV_GROUPS_STORAGE_KEY,
  CUSTOMIZATION_STORAGE_KEY,
];
