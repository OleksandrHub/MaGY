import { db, LOCAL_TABLE_NAMES, type LocalTableName } from '@/lib/db';
import { restoreConfigRecords } from './config';
import { toStoredRecord } from './records';
import { markRemoteTransaction, stampNow, tombstoneKey } from './stamps';
import { CONFIG_COLLECTION, type SyncRecord, type SyncSnapshot, type Tombstone } from './types';

const restoreTable = async (name: LocalTableName, records: readonly SyncRecord[]) => {
  const table = db.table<SyncRecord, string>(name);
  const stamp = stampNow();
  const kept = records.filter((record) => !record.deleted).map((record) => ({ ...record, ...stamp }));
  const keptIds = new Set(kept.map((record) => record.id));
  const removedIds = (await table.toCollection().primaryKeys()).filter((id) => !keptIds.has(id));
  const tombstones: Tombstone[] = removedIds.map((id) => ({ key: tombstoneKey(name, id), table: name, id, ...stamp }));
  await Promise.all([
    table.bulkDelete(removedIds),
    table.bulkPut(kept.map(toStoredRecord) as SyncRecord[]),
    db.tombstones.bulkPut(tombstones),
    db.tombstones.bulkDelete(kept.map((record) => tombstoneKey(name, record.id))),
  ]);
};

export const restoreSnapshot = async (snapshot: SyncSnapshot, tables: readonly LocalTableName[]): Promise<void> => {
  const present = tables.filter((name) => snapshot.collections[name]);
  await db.transaction('rw', [...present.map((name) => db.table(name)), db.tombstones], async (transaction) => {
    markRemoteTransaction(transaction);
    for (const name of present) await restoreTable(name, snapshot.collections[name]);
  });
  if (LOCAL_TABLE_NAMES.every((name) => tables.includes(name))) {
    restoreConfigRecords(snapshot.collections[CONFIG_COLLECTION]);
  }
};
