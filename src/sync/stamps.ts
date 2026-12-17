import Dexie, { type DeletingHookContext, type Table, type Transaction } from 'dexie';
import type { LocalTableName } from '@/lib/db';
import { getDeviceId } from './device';
import { SYNC_FIELDS, type SyncField, type SyncStamp, type Tombstone } from './types';

type StampedRecord = Partial<SyncStamp> & Record<string, unknown>;

const remoteTransactions = new WeakSet<Transaction>();

export const markRemoteTransaction = (transaction: Transaction): void => {
  remoteTransactions.add(transaction);
};

const isRemoteWrite = (transaction: Transaction | undefined): boolean =>
  !!transaction && (remoteTransactions.has(transaction) || isRemoteWrite(transaction.parent));

const isSyncField = (key: string): key is SyncField => (SYNC_FIELDS as readonly string[]).includes(key);

const sameValue = (a: unknown, b: unknown): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);

export const stampNow = (): SyncStamp => ({ updatedAt: new Date().toISOString(), updatedBy: getDeviceId() });

export const tombstoneKey = (table: LocalTableName, id: string): string => `${table}:${id}`;

const keepStampDroppedBy = (modifications: Record<string, unknown>, stored: StampedRecord) =>
  Object.fromEntries(
    SYNC_FIELDS.filter((field) => field in modifications && modifications[field] === undefined).map((field) => [
      field,
      stored[field],
    ])
  );

export const installSyncStamps = (
  table: Table,
  tableName: LocalTableName,
  saveTombstone: (tombstone: Tombstone) => Promise<unknown>
): void => {
  table.hook('creating', (_key, record: StampedRecord, transaction) => {
    if (isRemoteWrite(transaction)) return;
    Object.assign(record, stampNow());
  });

  table.hook('updating', (modifications, _key, stored: StampedRecord, transaction) => {
    if (isRemoteWrite(transaction)) return undefined;
    const changes = modifications as Record<string, unknown>;
    const changesContent = Object.keys(changes).some((key) => !isSyncField(key) && !sameValue(changes[key], stored[key]));
    return changesContent ? stampNow() : keepStampDroppedBy(changes, stored);
  });

  table.hook('deleting', function (this: DeletingHookContext<unknown, string>, key: string, _record, transaction) {
    if (isRemoteWrite(transaction)) return;
    const tombstone: Tombstone = { key: tombstoneKey(tableName, key), table: tableName, id: key, ...stampNow() };
    this.onsuccess = () => {
      Dexie.ignoreTransaction(() => saveTombstone(tombstone)).catch(() => undefined);
    };
  });
};
