import Dexie, { type Table } from 'dexie';
import type { Task } from '@/modules/tasks/types';
import type { Project } from '@/modules/projects/types';
import type { Goal, Note, Transaction, Wallet } from '@/types';
import type { TaxEntry } from '@/types';

/**
 * MaGY local database (Local-First, offline-first).
 *
 * Entity data lives in real IndexedDB tables with indexes, ready for queries
 * and future cross-device sync (see docs/specs/architecture-local-first.md).
 * App config (settings, enabled modules, language) stays in localStorage —
 * it is tiny and already persisted by Zustand.
 */
export class MaGYDatabase extends Dexie {
  /** All tasks, indexed by id and by common query fields. */
  tasks!: Table<Task, string>;
  /** All projects. */
  projects!: Table<Project, string>;
  /** Key-value store for future small entities (goals, wallets...). */
  kv!: Table<{ key: string; value: string }, string>;
  /** Keep-style notes (module 6). */
  notes!: Table<Note, string>;
  /** Long-term goals (module 7). */
  goals!: Table<Goal, string>;
  /** Budget wallets (module 9). */
  wallets!: Table<Wallet, string>;
  /** Budget transactions (module 9). */
  transactions!: Table<Transaction, string>;
  /** Tax ledger entries (module 9, tax ledger). */
  taxEntries!: Table<TaxEntry, string>;

  constructor() {
    super('magy-db');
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
  }
}

export const db = new MaGYDatabase();

/** Loads every entity table into one object (used at app startup). */
export const loadAllData = async (): Promise<{
  tasks: Task[];
  projects: Project[];
  notes: Note[];
  goals: Goal[];
  wallets: Wallet[];
  transactions: Transaction[];
  taxEntries: TaxEntry[];
}> => {
  const [tasks, projects, notes, goals, wallets, transactions, taxEntries] = await Promise.all([
    db.tasks.toArray(),
    db.projects.toArray(),
    db.notes.toArray(),
    db.goals.toArray(),
    db.wallets.toArray(),
    db.transactions.toArray(),
    db.taxEntries.toArray(),
  ]);
  return { tasks, projects, notes, goals, wallets, transactions, taxEntries };
};

/** Wipes all local data (IndexedDB tables). Config in localStorage is untouched. */
export const clearDatabase = async (): Promise<void> => {
  await Promise.all([
    db.tasks.clear(),
    db.projects.clear(),
    db.kv.clear(),
    db.notes.clear(),
    db.goals.clear(),
    db.wallets.clear(),
    db.transactions.clear(),
    db.taxEntries.clear(),
  ]);
};

/** List of localStorage keys that belong to MaGY app config (for backup). */
export const APP_CONFIG_KEYS = ['magy-settings-storage', 'magy-modules-storage', 'magy-i18n-storage'];
