import { db } from '@/lib/db';
import { getSyncMarkers } from '@/lib/syncMarkers';
import { hashString } from '@/utils/hash';
import { DriveApiError, createFile, findFile, getMeta, readFile, trashFile, writeFile } from './driveApi';
import { validToken } from './googleAuth';
import { claimDriveFile } from './driveOwner';
import { ensureDailyBackup, saveBackup } from './backups';
import { mergeSnapshot } from './merge';
import { SyncSnapshotError, applySnapshot, buildSnapshot, migrate } from './snapshot';
import {
  DRIVE_STATE_KEY_PREFIX,
  HttpStatus,
  SyncSnapshotErrorCode,
  WRITE_ATTEMPTS,
  type ApplyResult,
  type DriveFileMeta,
  type DriveSyncState,
  type SyncSnapshot,
} from './types';

export class DriveSyncConflictError extends Error {
  constructor() {
    super('magy-data.json kept changing during sync');
  }
}

const EMPTY_STATE: DriveSyncState = { fileId: '', lastVersion: '', lastHash: '', syncedChangeAt: 0 };

const stateKey = () => `${DRIVE_STATE_KEY_PREFIX}${db.name}`;

export const readSyncState = (): DriveSyncState => {
  try {
    const raw = localStorage.getItem(stateKey());
    return raw ? { ...EMPTY_STATE, ...(JSON.parse(raw) as Partial<DriveSyncState>) } : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
};

const saveSyncState = (patch: Partial<DriveSyncState>) =>
  localStorage.setItem(stateKey(), JSON.stringify({ ...readSyncState(), ...patch }));

export const hasUnsyncedChanges = (): boolean =>
  getSyncMarkers(db.name).localChangeAt > readSyncState().syncedChangeAt;

const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const canonical = (snapshot: SyncSnapshot): SyncSnapshot => ({
  ...snapshot,
  collections: Object.fromEntries(
    Object.keys(snapshot.collections)
      .sort()
      .map((name) => [name, [...snapshot.collections[name]].sort(byId)])
  ),
  appliedInbox: [...snapshot.appliedInbox].sort(),
});

const contentHash = (snapshot: SyncSnapshot) => hashString(JSON.stringify({ ...canonical(snapshot), exportedAt: '' }));

const serialize = (snapshot: SyncSnapshot) =>
  JSON.stringify({ ...canonical(snapshot), exportedAt: new Date().toISOString() }, null, 2);

const parseRemote = (text: string): SyncSnapshot => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SyncSnapshotError(SyncSnapshotErrorCode.Invalid);
  }
  return migrate(raw);
};

const requireToken = (): string => {
  const token = validToken();
  if (!token) throw new DriveApiError(HttpStatus.Unauthorized, 'no-token');
  return token;
};

const isMissingFile = (error: unknown) => error instanceof DriveApiError && error.status === HttpStatus.NotFound;

const ensureFile = async (token: string): Promise<string> => {
  const { fileId } = readSyncState();
  if (fileId) return fileId;
  const found = await findFile(token);
  if (found) {
    saveSyncState({ fileId: found.id, lastVersion: '', lastHash: '' });
    return found.id;
  }
  const local = await buildSnapshot();
  const created = await createFile(token, serialize(local));
  saveSyncState({ fileId: created.id, lastVersion: created.version, lastHash: contentHash(local) });
  return created.id;
};

const metaOfLiveFile = async (token: string): Promise<DriveFileMeta> => {
  const fileId = await ensureFile(token);
  try {
    return await getMeta(token, fileId);
  } catch (error) {
    if (!isMissingFile(error)) throw error;
    saveSyncState({ fileId: '', lastVersion: '', lastHash: '' });
    return getMeta(token, await ensureFile(token));
  }
};

const runCycle = async (): Promise<ApplyResult> => {
  const token = requireToken();
  const startedChangeAt = getSyncMarkers(db.name).localChangeAt;
  const changedTables = new Set<ApplyResult['changedTables'][number]>();
  const changedConfigKeys = new Set<string>();
  const result = (): ApplyResult => ({ changedTables: [...changedTables], changedConfigKeys: [...changedConfigKeys] });

  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt += 1) {
    const meta = await metaOfLiveFile(token);
    claimDriveFile(meta.id, db.name);
    const state = readSyncState();
    const local = await buildSnapshot();
    let merged = local;
    let remoteHash = state.lastHash;
    let remoteText: string | null = null;

    if (meta.version !== state.lastVersion) {
      remoteText = await readFile(token, meta.id);
      const remote = parseRemote(remoteText);
      remoteHash = contentHash(remote);
      merged = mergeSnapshot(local, remote);
    }

    const mergedHash = contentHash(merged);
    if (mergedHash !== remoteHash || mergedHash !== contentHash(local)) {
      await ensureDailyBackup(token, async () => {
        const content = remoteText ?? (await readFile(token, meta.id));
        return { snapshot: parseRemote(content), content };
      });
    }

    if (merged !== local) {
      const applied = await applySnapshot(merged, local);
      applied.changedTables.forEach((name) => changedTables.add(name));
      applied.changedConfigKeys.forEach((key) => changedConfigKeys.add(key));
    }

    if (mergedHash === remoteHash) {
      saveSyncState({ lastVersion: meta.version, lastHash: mergedHash, syncedChangeAt: startedChangeAt });
      return result();
    }

    const latest = await getMeta(token, meta.id);
    if (latest.version !== meta.version) continue;
    const written = await writeFile(token, meta.id, serialize(merged));
    saveSyncState({ lastVersion: written.version, lastHash: mergedHash, syncedChangeAt: startedChangeAt });
    return result();
  }
  throw new DriveSyncConflictError();
};

let running: Promise<ApplyResult> | null = null;
let queued: Promise<ApplyResult> | null = null;

export const syncNow = (): Promise<ApplyResult> => {
  if (!running) {
    running = runCycle().finally(() => {
      running = null;
    });
    return running;
  }
  queued ??= running
    .catch(() => undefined)
    .then(() => {
      queued = null;
      return syncNow();
    });
  return queued;
};

export const createManualBackup = async (label = ''): Promise<void> => {
  const token = requireToken();
  const local = await buildSnapshot();
  await saveBackup(token, local, serialize(local), label);
};

export const readBackup = async (fileId: string): Promise<SyncSnapshot> =>
  parseRemote(await readFile(requireToken(), fileId));

export const deleteBackup = async (fileId: string): Promise<void> => trashFile(requireToken(), fileId);
