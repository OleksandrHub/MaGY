import { db, loadAllData, LOCAL_TABLE_NAMES, type LocalTableName } from '@/lib/db';
import { applyConfigRecords, readAppliedInbox, readConfigRecords, writeAppliedInbox } from './config';
import { mergeCollection } from './merge';
import {
  isLooseRecord,
  sameStamp,
  stampOf,
  toStoredRecord,
  toSyncRecord,
  tombstoneToRecord,
} from './records';
import { markRemoteTransaction, tombstoneKey } from './stamps';
import {
  CONFIG_COLLECTION,
  LEGACY_PAYLOAD_VERSION,
  SYNC_FILE_VERSION,
  SYNC_SCHEMA,
  SyncSnapshotErrorCode,
  type ApplyResult,
  type RecordCounts,
  type SyncCollections,
  type SyncRecord,
  type SyncSnapshot,
  type Tombstone,
} from './types';

export class SyncSnapshotError extends Error {
  readonly code: SyncSnapshotErrorCode;

  constructor(code: SyncSnapshotErrorCode) {
    super(`magy-sync snapshot: ${code}`);
    this.code = code;
  }
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const toRecords = (value: unknown): SyncRecord[] =>
  Array.isArray(value) ? value.filter(isLooseRecord).map(toSyncRecord) : [];

const recordsOf = (tables: Record<string, unknown>, names: readonly string[]): SyncCollections =>
  Object.fromEntries(names.map((name) => [name, toRecords(tables[name])]));

const configRecordsOf = (config: unknown): SyncRecord[] =>
  Object.entries(isPlainObject(config) ? config : {})
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([id, value]) => toSyncRecord({ id, value }));

const emptySnapshot = (collections: SyncCollections, appliedInbox: string[] = []): SyncSnapshot => ({
  schema: SYNC_SCHEMA,
  version: SYNC_FILE_VERSION,
  exportedAt: new Date().toISOString(),
  collections,
  appliedInbox,
});

const isUntouchedSince = (current: SyncRecord | undefined, base: SyncRecord | undefined) => {
  if (!base || base.deleted) return !current;
  return !!current && sameStamp(stampOf(current), base);
};

const changedRecords = (merged: readonly SyncRecord[] = [], local: readonly SyncRecord[] = []) => {
  const localById = new Map(local.map((record) => [record.id, record]));
  return merged
    .filter((record) => record !== localById.get(record.id))
    .map((record) => ({ record, base: localById.get(record.id) }));
};

const applyTable = async (name: LocalTableName, merged: SyncSnapshot, local: SyncSnapshot): Promise<number> => {
  const changes = changedRecords(merged.collections[name], local.collections[name]);
  if (changes.length === 0) return 0;
  const table = db.table<SyncRecord, string>(name);
  const current = await table.bulkGet(changes.map(({ record }) => record.id));
  const safe = changes.filter(({ base }, index) => isUntouchedSince(current[index], base)).map(({ record }) => record);
  const removed = safe.filter((record) => record.deleted);
  const kept = safe.filter((record) => !record.deleted);
  const tombstones: Tombstone[] = removed.map((record) => ({
    key: tombstoneKey(name, record.id),
    table: name,
    id: record.id,
    ...stampOf(record),
  }));
  await Promise.all([
    table.bulkDelete(removed.map((record) => record.id)),
    table.bulkPut(kept.map(toStoredRecord) as SyncRecord[]),
    db.tombstones.bulkPut(tombstones),
    db.tombstones.bulkDelete(kept.map((record) => tombstoneKey(name, record.id))),
  ]);
  return safe.length;
};

export const buildSnapshot = async (): Promise<SyncSnapshot> => {
  const [data, tombstones] = await Promise.all([loadAllData(), db.tombstones.toArray()]);
  const collections: SyncCollections = Object.fromEntries(
    LOCAL_TABLE_NAMES.map((name) => [
      name,
      mergeCollection(
        toRecords(data[name]),
        tombstones.filter((tombstone) => tombstone.table === name).map(tombstoneToRecord)
      ),
    ])
  );
  collections[CONFIG_COLLECTION] = readConfigRecords();
  return emptySnapshot(collections, readAppliedInbox());
};

export const applySnapshot = async (merged: SyncSnapshot, local: SyncSnapshot): Promise<ApplyResult> => {
  const changedTables: LocalTableName[] = [];
  const recordCounts: RecordCounts = {};
  await db.transaction('rw', [...LOCAL_TABLE_NAMES.map((name) => db.table(name)), db.tombstones], async (transaction) => {
    markRemoteTransaction(transaction);
    for (const name of LOCAL_TABLE_NAMES) {
      const applied = await applyTable(name, merged, local);
      if (applied === 0) continue;
      changedTables.push(name);
      recordCounts[name] = applied;
    }
  });
  const changedConfigKeys = applyConfigRecords(merged.collections[CONFIG_COLLECTION], local.collections[CONFIG_COLLECTION]);
  writeAppliedInbox(merged.appliedInbox);
  return { changedTables, changedConfigKeys, recordCounts, pushedSettings: 0 };
};

export const migrate = (raw: unknown): SyncSnapshot => {
  if (!isPlainObject(raw)) throw new SyncSnapshotError(SyncSnapshotErrorCode.Invalid);

  if (raw.app === SYNC_SCHEMA && raw.version === LEGACY_PAYLOAD_VERSION) {
    const collections = recordsOf(raw, LOCAL_TABLE_NAMES);
    collections[CONFIG_COLLECTION] = configRecordsOf(raw.config);
    return emptySnapshot(collections);
  }

  if (raw.schema !== SYNC_SCHEMA || typeof raw.version !== 'number') {
    throw new SyncSnapshotError(SyncSnapshotErrorCode.Invalid);
  }
  if (raw.version > SYNC_FILE_VERSION) throw new SyncSnapshotError(SyncSnapshotErrorCode.TooNew);
  if (!isPlainObject(raw.collections)) throw new SyncSnapshotError(SyncSnapshotErrorCode.Invalid);

  const appliedInbox = Array.isArray(raw.appliedInbox)
    ? raw.appliedInbox.filter((id): id is string => typeof id === 'string')
    : [];
  return {
    ...emptySnapshot(recordsOf(raw.collections, Object.keys(raw.collections)), appliedInbox),
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : new Date().toISOString(),
  };
};
