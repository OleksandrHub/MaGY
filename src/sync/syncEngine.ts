import { db, LOCAL_TABLE_NAMES } from '@/lib/db';
import { getSyncMarkers } from '@/lib/syncMarkers';
import { hashString } from '@/utils/hash';
import { DriveApiError, createFile, findFile, getMeta, readFile, trashFile, writeFile } from './driveApi';
import { validToken } from './googleAuth';
import { claimDriveFile } from './driveOwner';
import { ensureDailyBackup, saveBackup } from './backups';
import { mergeSnapshot } from './merge';
import { sameStamp, stampOf } from './records';
import { exportSchedule } from './scheduleExport';
import { SyncSnapshotError, applySnapshot, buildSnapshot, migrate } from './snapshot';
import {
  CONFIG_COLLECTION,
  DRIVE_STATE_KEY_PREFIX,
  HttpStatus,
  SyncMode,
  SyncSnapshotErrorCode,
  WRITE_ATTEMPTS,
  type ApplyResult,
  type DriveFileMeta,
  type DriveSyncState,
  type SyncRecord,
  type SyncRunOptions,
  type SyncSnapshot,
} from './types';

export class DriveSyncConflictError extends Error {
  constructor() {
    super('magy-data.json kept changing during sync');
  }
}

const EMPTY_STATE: DriveSyncState = { fileId: '', syncedChangeAt: 0, remoteVersion: '' };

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

const ensureFile = async (token: string, mode: SyncMode): Promise<string | null> => {
  const { fileId } = readSyncState();
  if (fileId) return fileId;
  const found = await findFile(token);
  if (found) {
    saveSyncState({ fileId: found.id });
    return found.id;
  }
  if (mode === SyncMode.Pull) return null;
  const created = await createFile(token, serialize(await buildSnapshot()));
  saveSyncState({ fileId: created.id });
  return created.id;
};

const metaOfLiveFile = async (token: string, mode: SyncMode): Promise<DriveFileMeta | null> => {
  const fileId = await ensureFile(token, mode);
  if (!fileId) return null;
  try {
    return await getMeta(token, fileId);
  } catch (error) {
    if (!isMissingFile(error)) throw error;
    saveSyncState({ fileId: '' });
    const recreated = await ensureFile(token, mode);
    return recreated ? getMeta(token, recreated) : null;
  }
};

const EMPTY_RESULT: ApplyResult = { changedTables: [], changedConfigKeys: [], recordCounts: {}, pushedSettings: 0 };

const isPushed = (record: SyncRecord, known: Map<string, SyncRecord>) => {
  const previous = known.get(record.id);
  return !previous || previous.deleted !== record.deleted || !sameStamp(stampOf(previous), stampOf(record));
};

const countPushed = (name: string, merged: SyncSnapshot, remote: SyncSnapshot): number => {
  const known = new Map((remote.collections[name] ?? []).map((record) => [record.id, record]));
  return (merged.collections[name] ?? []).filter((record) => isPushed(record, known)).length;
};

const describePush = (merged: SyncSnapshot, remote: SyncSnapshot): ApplyResult => ({
  ...EMPTY_RESULT,
  recordCounts: Object.fromEntries(
    LOCAL_TABLE_NAMES.map((name) => [name, countPushed(name, merged, remote)]).filter(([, count]) => Number(count) > 0)
  ),
  pushedSettings: countPushed(CONFIG_COLLECTION, merged, remote),
});

const pull = async (token: string, meta: DriveFileMeta, options: SyncRunOptions): Promise<ApplyResult> => {
  if (options.onlyIfChanged && meta.version === readSyncState().remoteVersion) return EMPTY_RESULT;
  const local = await buildSnapshot();
  const remote = parseRemote(await readFile(token, meta.id));
  const result = await applySnapshot(mergeSnapshot(local, remote), local);
  saveSyncState({ remoteVersion: meta.version });
  return result;
};

const push = async (token: string): Promise<ApplyResult> => {
  const startedChangeAt = getSyncMarkers(db.name).localChangeAt;
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt += 1) {
    const meta = await metaOfLiveFile(token, SyncMode.Push);
    if (!meta) return EMPTY_RESULT;
    claimDriveFile(meta.id, db.name);
    const local = await buildSnapshot();
    const remoteText = await readFile(token, meta.id);
    const remote = parseRemote(remoteText);
    const merged = mergeSnapshot(local, remote);
    const mergedHash = contentHash(merged);
    let version = meta.version;
    let result = EMPTY_RESULT;

    if (mergedHash !== contentHash(remote)) {
      await ensureDailyBackup(token, async () => ({ snapshot: remote, content: remoteText }));
      const latest = await getMeta(token, meta.id);
      if (latest.version !== meta.version) continue;
      version = (await writeFile(token, meta.id, serialize(merged))).version;
      result = describePush(merged, remote);
    }
    const localHasEverything = mergedHash === contentHash(local);
    saveSyncState({ syncedChangeAt: startedChangeAt, ...(localHasEverything && { remoteVersion: version }) });
    await exportSchedule(token).catch(() => undefined);
    return result;
  }
  throw new DriveSyncConflictError();
};

const runCycle = async (mode: SyncMode, options: SyncRunOptions): Promise<ApplyResult> => {
  const token = requireToken();
  if (mode === SyncMode.Push) return push(token);
  const meta = await metaOfLiveFile(token, mode);
  if (!meta) return EMPTY_RESULT;
  claimDriveFile(meta.id, db.name);
  return pull(token, meta, options);
};

let chain: Promise<unknown> = Promise.resolve();

export const syncNow = (mode: SyncMode, options: SyncRunOptions = {}): Promise<ApplyResult> => {
  const next = chain.catch(() => undefined).then(() => runCycle(mode, options));
  chain = next;
  return next;
};

export const createManualBackup = async (label = ''): Promise<void> => {
  const token = requireToken();
  const local = await buildSnapshot();
  await saveBackup(token, local, serialize(local), label);
};

export const readBackup = async (fileId: string): Promise<SyncSnapshot> =>
  parseRemote(await readFile(requireToken(), fileId));

export const deleteBackup = async (fileId: string): Promise<void> => trashFile(requireToken(), fileId);
