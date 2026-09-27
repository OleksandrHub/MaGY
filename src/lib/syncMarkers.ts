import type { SyncMarkers } from '@/store/types/sync';

// Sync markers — see docs/dev/sync-reminder.md.

// #region Constants

const KEY_PREFIX = 'magy-sync-markers-';

const EMPTY: SyncMarkers = { localChangeAt: 0, syncedAt: 0, snapshotId: '' };

// #endregion

// #region Internal helpers

const cache = new Map<string, SyncMarkers>();
const listeners = new Set<() => void>();
let flushScheduled = false;
const pendingWrites = new Set<string>();

const read = (dbName: string): SyncMarkers => {
  const cached = cache.get(dbName);
  if (cached) return cached;
  let markers = EMPTY;
  try {
    const raw = localStorage.getItem(KEY_PREFIX + dbName);
    if (raw) markers = { ...EMPTY, ...(JSON.parse(raw) as Partial<SyncMarkers>) };
  } catch {
    /* ignore */
  }
  cache.set(dbName, markers);
  return markers;
};

const flush = () => {
  flushScheduled = false;
  pendingWrites.forEach((dbName) => {
    try {
      localStorage.setItem(KEY_PREFIX + dbName, JSON.stringify(read(dbName)));
    } catch {
      /* ignore */
    }
  });
  pendingWrites.clear();
  listeners.forEach((listener) => listener());
};

const write = (dbName: string, markers: SyncMarkers) => {
  cache.set(dbName, markers);
  pendingWrites.add(dbName);
  if (!flushScheduled) {
    flushScheduled = true;
    queueMicrotask(flush);
  }
};

// #endregion

// #region Public API

export const getSyncMarkers = (dbName: string): SyncMarkers => read(dbName);

export const markLocalChange = (dbName: string): void => {
  write(dbName, { ...read(dbName), localChangeAt: Date.now() });
};

export const markSynced = (dbName: string, snapshotId: string, at = Date.now()): void => {
  write(dbName, { ...read(dbName), syncedAt: at, snapshotId });
  flush();
};

export const subscribeSyncMarkers = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// #endregion
