import { create } from 'zustand';
import { toast } from 'sonner';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  orderBy,
  onSnapshot,
  limit,
  writeBatch,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firestore';
import { useI18nStore } from '@/i18n/useI18nStore';
import {
  db,
  loadAllData,
  clearDatabase,
  APP_CONFIG_KEYS,
} from '@/lib/db';
import { getSyncMarkers, markSynced } from '@/lib/syncMarkers';
import { SyncReminder, type SyncMarkers } from '@/store/types/sync';
import type { Task } from '@/modules/tasks/types';
import type { Project } from '@/modules/projects/types';
import type { Goal, Note, Transaction, Wallet, TaxEntry } from '@/types';

// Per-table item counts — the cheap comparison used to spot conflicts.
export interface SyncCounts {
  tasks: number;
  projects: number;
  notes: number;
  goals: number;
  wallets: number;
  transactions: number;
  taxEntries: number;
}

// Metadata of one pushed snapshot (the heavy payload lives in sub-chunks).
export interface SyncSnapshotMeta {
  id: string;
  deviceName: string;
  pushedAt: string;
  counts: SyncCounts;
  chunkCount: number;
  totalBytes: number;
}

// What a full snapshot contains — every local table + app config.
export interface SyncPayload {
  app: 'magy-sync';
  version: 2;
  pushedAt: string;
  tasks: Task[];
  projects: Project[];
  notes: Note[];
  goals: Goal[];
  wallets: Wallet[];
  transactions: Transaction[];
  taxEntries: TaxEntry[];
  config: Record<string, string>;
}

// Chunk ceiling — Firestore documents are limited to ~1 MiB, so a snapshot
// payload is split into JSON chunks of this many characters.
const CHUNK_CHARS = 250_000;

// How many snapshots to keep per user. Every push uploads the whole local
// database again, so without pruning the Firestore quota grows forever —
// see docs/dev/firestore-quota.md.
const KEEP_SNAPSHOTS = 5;

// Spark plan storage ceiling (1 GiB) and the share at which we warn.
const QUOTA_BYTES = 1024 * 1024 * 1024;
const QUOTA_WARN_RATIO = 0.8;

// localStorage key holding this device's display name (never synced).
const DEVICE_NAME_KEY = 'magy-device-name';

// A friendly default device name derived from the user agent.
const defaultDeviceName = (): string => {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iPhone/iPad';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Device';
};

// Reads the stored device name, falling back to a UA-derived default.
export const getDeviceName = (): string => {
  const stored = localStorage.getItem(DEVICE_NAME_KEY);
  return stored || defaultDeviceName();
};

// Persists the device name locally (it describes this device only).
export const setDeviceName = (name: string): void => {
  localStorage.setItem(DEVICE_NAME_KEY, name.trim() || defaultDeviceName());
};

// Summarizes a payload/table set into per-table counts.
const toCounts = (payload: SyncPayload): SyncCounts => ({
  tasks: payload.tasks.length,
  projects: payload.projects.length,
  notes: payload.notes.length,
  goals: payload.goals.length,
  wallets: payload.wallets.length,
  transactions: payload.transactions.length,
  taxEntries: payload.taxEntries.length,
});

// Counts a SyncCounts object into a total item number.
export const sumCounts = (counts: SyncCounts): number =>
  counts.tasks + counts.projects + counts.notes + counts.goals + counts.wallets + counts.transactions + counts.taxEntries;

// Builds the payload of the local device (all tables + config).
export const buildLocalPayload = async (): Promise<SyncPayload> => {
  const data = await loadAllData();
  const config: Record<string, string> = {};
  for (const key of APP_CONFIG_KEYS) {
    const value = localStorage.getItem(key);
    if (value !== null) config[key] = value;
  }
  return {
    app: 'magy-sync',
    version: 2,
    pushedAt: new Date().toISOString(),
    ...data,
    config,
  };
};

interface SyncState {
  // False when Firestore is unreachable/unconfigured — UI shows a hint.
  available: boolean;
  ready: boolean;
  snapshots: SyncSnapshotMeta[];
  pushing: boolean;
  pulling: boolean;
  merging: boolean;
  init: (user: { uid: string }) => void;
  reset: () => void;
  // Pushes the full local state as a new snapshot.
  push: () => Promise<void>;
  // Restores a snapshot: wipes local data, loads the snapshot, reloads.
  pull: (snapshotId: string) => Promise<void>;
  // Merges a snapshot into local data: union by id, keeping the newer version
  // of each item — nothing is deleted. The merged state is pushed back as a
  // fresh snapshot so other devices can merge it too.
  merge: (snapshotId: string) => Promise<void>;
  // Deletes a snapshot (metadata + chunks).
  deleteSnapshot: (snapshotId: string) => Promise<void>;
  // Deletes all of my snapshots (selective reset, cloud scope). Returns the count.
  clearOwnSnapshots: () => Promise<number>;
}

// Bytes currently held by this user's snapshots (metadata is negligible).
export const usedBytes = (snapshots: SyncSnapshotMeta[]): number =>
  snapshots.reduce((sum, snap) => sum + (snap.totalBytes ?? 0), 0);

// Share of the Spark storage quota used, 0..1+ — see docs/dev/firestore-quota.md.
export const quotaRatio = (snapshots: SyncSnapshotMeta[]): number =>
  usedBytes(snapshots) / QUOTA_BYTES;

export const isQuotaWarning = (snapshots: SyncSnapshotMeta[]): boolean =>
  quotaRatio(snapshots) >= QUOTA_WARN_RATIO;

export const SNAPSHOT_RETENTION = KEEP_SNAPSHOTS;

const t = () => useI18nStore.getState().t;

// Compares this device with the newest cloud snapshot — see docs/dev/sync-reminder.md.
export const getSyncReminder = (markers: SyncMarkers, snapshots: SyncSnapshotMeta[]): SyncReminder => {
  const unsent = markers.localChangeAt > markers.syncedAt;
  const latest = snapshots[0];
  const outdated =
    !!latest && latest.id !== markers.snapshotId && Date.parse(latest.pushedAt) > markers.syncedAt;
  if (outdated && (unsent || markers.syncedAt === 0)) return SyncReminder.Diverged;
  if (outdated) return SyncReminder.Outdated;
  if (unsent) return SyncReminder.Unsent;
  return SyncReminder.None;
};

const adoptLegacyBaseline = (snapshots: SyncSnapshotMeta[]) => {
  const latest = snapshots[0];
  if (!latest || getSyncMarkers(db.name).syncedAt > 0) return;
  if (latest.deviceName !== getDeviceName()) return;
  markSynced(db.name, latest.id, Date.parse(latest.pushedAt) || Date.now());
};

// Best available timestamp of an item — used to prefer the newer version on merge.
const itemTime = (item: Record<string, unknown>): string => {
  const value = item.updatedAt ?? item.createdAt ?? item.at ?? item.date;
  return typeof value === 'string' ? value : '';
};

// Unions two lists by id, keeping the newer version of each item.
const mergeById = <T extends { id: string }>(local: T[], remote: T[]): T[] => {
  const merged = new Map<string, T>();
  local.forEach((item) => merged.set(item.id, item));
  remote.forEach((item) => {
    const existing = merged.get(item.id);
    if (
      !existing ||
      itemTime(item as unknown as Record<string, unknown>) >
        itemTime(existing as unknown as Record<string, unknown>)
    ) {
      merged.set(item.id, item);
    }
  });
  return Array.from(merged.values());
};

// Reads all chunk docs of a snapshot in index order and joins them.
const readChunks = async (db: Firestore, uid: string, snapshotId: string): Promise<string> => {
  const chunkSnap = await getDocs(collection(db, 'sync', uid, 'snapshots', snapshotId, 'chunks'));
  const chunks = chunkSnap.docs
    .map((d) => ({ index: Number(d.id), data: d.data().data as string }))
    .sort((a, b) => a.index - b.index)
    .map((c) => c.data);
  return chunks.join('');
};

// Writes a payload as metadata + chunk docs in one atomic batch.
const writeSnapshot = async (db: Firestore, uid: string, payload: SyncPayload): Promise<string> => {
  const json = JSON.stringify(payload);
  const chunks: string[] = [];
  for (let i = 0; i < json.length; i += CHUNK_CHARS) {
    chunks.push(json.slice(i, i + CHUNK_CHARS));
  }
  const snapshotsCol = collection(db, 'sync', uid, 'snapshots');
  const metaRef = doc(snapshotsCol);
  const batch = writeBatch(db);
  batch.set(metaRef, {
    deviceName: getDeviceName(),
    pushedAt: payload.pushedAt,
    counts: toCounts(payload),
    chunkCount: chunks.length,
    totalBytes: json.length,
  });
  const chunksCol = collection(db, 'sync', uid, 'snapshots', metaRef.id, 'chunks');
  chunks.forEach((data, index) => {
    batch.set(doc(chunksCol, String(index)), { index, data });
  });
  await batch.commit();
  return metaRef.id;
};

// Deletes a snapshot's chunks and its metadata doc in one batch.
const removeSnapshot = async (db: Firestore, uid: string, snapshotId: string): Promise<void> => {
  const chunkSnap = await getDocs(collection(db, 'sync', uid, 'snapshots', snapshotId, 'chunks'));
  const batch = writeBatch(db);
  chunkSnap.docs.forEach((d) => batch.delete(d.ref));
  batch.delete(doc(db, 'sync', uid, 'snapshots', snapshotId));
  await batch.commit();
};

// Keeps only the newest KEEP_SNAPSHOTS snapshots — see docs/dev/firestore-quota.md.
const pruneSnapshots = async (db: Firestore, uid: string): Promise<void> => {
  const snap = await getDocs(
    query(collection(db, 'sync', uid, 'snapshots'), orderBy('pushedAt', 'desc'))
  );
  const stale = snap.docs.slice(KEEP_SNAPSHOTS);
  for (const d of stale) {
    await removeSnapshot(db, uid, d.id).catch(() => {});
  }
};

export const useSyncStore = create<SyncState>((set, get) => {
  let unsubscribers: Unsubscribe[] = [];

  const subscribe = (uid: string) => {
    const fdb = getFirestoreDb();
    if (!fdb) {
      set({ available: false, ready: true });
      return;
    }
    unsubscribers.push(
      onSnapshot(
        query(collection(fdb, 'sync', uid, 'snapshots'), orderBy('pushedAt', 'desc'), limit(30)),
        (snap) => {
          const snapshots: SyncSnapshotMeta[] = snap.docs.map((d) => ({
            id: d.id,
            deviceName: (d.data().deviceName as string) ?? 'Device',
            pushedAt: (d.data().pushedAt as string) ?? '',
            counts: d.data().counts as SyncCounts,
            chunkCount: (d.data().chunkCount as number) ?? 0,
            totalBytes: (d.data().totalBytes as number) ?? 0,
          }));
          adoptLegacyBaseline(snapshots);
          set({ snapshots, available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      )
    );
  };

  return {
    available: false,
    ready: false,
    snapshots: [],
    pushing: false,
    pulling: false,
    merging: false,

    init: (user) => {
      get().reset();
      const fdb = getFirestoreDb();
      if (!fdb || !user.uid) {
        set({ available: false, ready: true });
        return;
      }
      // `ready` flips to true in the first snapshot/error callback, so the UI
      // shows loading — not the "unavailable" hint — while Firestore answers.
      subscribe(user.uid);
    },

    reset: () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      unsubscribers = [];
      set({ available: false, ready: false, snapshots: [], merging: false });
    },

    push: async () => {
      const user = useSyncUidRef.current;
      const fdb = getFirestoreDb();
      if (!fdb || !user) {
        toast.error(t()('sync.unavailable'));
        return;
      }
      if (get().pushing) return;
      set({ pushing: true });
      try {
        const payload = await buildLocalPayload();
        const snapshotId = await writeSnapshot(fdb, user, payload);
        markSynced(db.name, snapshotId);
        await pruneSnapshots(fdb, user).catch(() => {});
        toast.success(t()('toast.syncPushed'));
      } catch {
        toast.error(t()('sync.error'));
      } finally {
        set({ pushing: false });
      }
    },

    merge: async (snapshotId) => {
      const user = useSyncUidRef.current;
      const fdb = getFirestoreDb();
      if (!fdb || !user) return;
      if (get().merging) return;
      set({ merging: true });
      try {
        const metaSnap = await getDoc(doc(fdb, 'sync', user, 'snapshots', snapshotId));
        if (!metaSnap.exists()) throw new Error('missing snapshot');
        const json = await readChunks(fdb, user, snapshotId);
        const payload = JSON.parse(json) as SyncPayload;

        // Union local + snapshot by id — items only on one side are kept.
        const local = await loadAllData();
        const tasks = mergeById(local.tasks, payload.tasks ?? []);
        const projects = mergeById(local.projects, payload.projects ?? []);
        const notes = mergeById(local.notes, payload.notes ?? []);
        const goals = mergeById(local.goals, payload.goals ?? []);
        const wallets = mergeById(local.wallets, payload.wallets ?? []);
        const transactions = mergeById(local.transactions, payload.transactions ?? []);
        const taxEntries = mergeById(local.taxEntries, payload.taxEntries ?? []);

        await db.tasks.bulkPut(tasks);
        await db.projects.bulkPut(projects);
        await db.notes.bulkPut(notes);
        await db.goals.bulkPut(goals);
        await db.wallets.bulkPut(wallets);
        await db.transactions.bulkPut(transactions);
        await db.taxEntries.bulkPut(taxEntries);

        // Publish the merged state as a new snapshot so other devices can merge it too.
        const mergedId = await writeSnapshot(fdb, user, await buildLocalPayload());
        markSynced(db.name, mergedId);

        toast.success(t()('toast.syncMerged'));
        window.location.reload();
      } catch {
        toast.error(t()('sync.error'));
      } finally {
        set({ merging: false });
      }
    },

    pull: async (snapshotId) => {
      const user = useSyncUidRef.current;
      const fdb = getFirestoreDb();
      if (!fdb || !user) return;
      if (get().pulling) return;
      set({ pulling: true });
      try {
        const metaSnap = await getDoc(doc(fdb, 'sync', user, 'snapshots', snapshotId));
        if (!metaSnap.exists()) throw new Error('missing snapshot');
        const json = await readChunks(fdb, user, snapshotId);
        const payload = JSON.parse(json) as SyncPayload;

        // Replace everything: wipe tables, write the snapshot's data.
        await clearDatabase();
        await db.tasks.bulkPut(payload.tasks ?? []);
        await db.projects.bulkPut(payload.projects ?? []);
        await db.notes.bulkPut(payload.notes ?? []);
        await db.goals.bulkPut(payload.goals ?? []);
        await db.wallets.bulkPut(payload.wallets ?? []);
        await db.transactions.bulkPut(payload.transactions ?? []);
        await db.taxEntries.bulkPut(payload.taxEntries ?? []);
        for (const [key, value] of Object.entries(payload.config ?? {})) {
          localStorage.setItem(key, value as string);
        }
        markSynced(db.name, snapshotId);

        toast.success(t()('toast.syncPulled'));
        window.location.reload();
      } catch {
        toast.error(t()('sync.error'));
      } finally {
        set({ pulling: false });
      }
    },

    deleteSnapshot: async (snapshotId) => {
      const user = useSyncUidRef.current;
      const fdb = getFirestoreDb();
      if (!fdb || !user) return;
      try {
        await removeSnapshot(fdb, user, snapshotId);
        toast.success(t()('toast.syncDeleted'));
      } catch {
        toast.error(t()('sync.error'));
      }
    },

    clearOwnSnapshots: async () => {
      const user = useSyncUidRef.current;
      const fdb = getFirestoreDb();
      if (!fdb || !user) return 0;
      try {
        const snap = await getDocs(collection(fdb, 'sync', user, 'snapshots'));
        let deleted = 0;
        for (const d of snap.docs) {
          await removeSnapshot(fdb, user, d.id).catch(() => {});
          deleted += 1;
        }
        set({ snapshots: [] });
        return deleted;
      } catch {
        toast.error(t()('sync.error'));
        return 0;
      }
    },
  };
});

// Holds the current user's uid without importing the auth store (avoids cycles).
export const useSyncUidRef = { current: '' };
