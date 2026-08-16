import Dexie, { type Table } from 'dexie';
import type { Task } from '@/modules/tasks/types';
import type { Project } from '@/modules/projects/types';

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
  /** Key-value store for future small entities (notes, goals, wallets...). */
  kv!: Table<{ key: string; value: string }, string>;

  constructor() {
    super('magy-db');
    this.version(1).stores({
      tasks: 'id, projectId, dueDate, type, isCompleted',
      projects: 'id, isArchived',
      kv: 'key',
    });
  }
}

export const db = new MaGYDatabase();

/** Loads every entity table into one object (used at app startup). */
export const loadAllData = async (): Promise<{ tasks: Task[]; projects: Project[] }> => {
  const [tasks, projects] = await Promise.all([db.tasks.toArray(), db.projects.toArray()]);
  return { tasks, projects };
};

/** Wipes all local data (IndexedDB tables). Config in localStorage is untouched. */
export const clearDatabase = async (): Promise<void> => {
  await Promise.all([db.tasks.clear(), db.projects.clear(), db.kv.clear()]);
};

/** List of localStorage keys that belong to MaGY app config (for backup). */
export const APP_CONFIG_KEYS = ['magy-settings-storage', 'magy-modules-storage', 'magy-i18n-storage'];
