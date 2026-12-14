import { LEGACY_DEVICE, LEGACY_UPDATED_AT, type SyncRecord, type SyncStamp, type Tombstone } from './types';

type LooseRecord = { id: string } & Partial<SyncStamp> & Record<string, unknown>;

const isIsoTimestamp = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));

export const normalizeTimestamp = (value: unknown): string =>
  isIsoTimestamp(value) ? new Date(value).toISOString() : LEGACY_UPDATED_AT;

export const stampOf = (record: Partial<SyncStamp> | undefined): SyncStamp => ({
  updatedAt: normalizeTimestamp(record?.updatedAt),
  updatedBy: typeof record?.updatedBy === 'string' && record.updatedBy ? record.updatedBy : LEGACY_DEVICE,
});

export const sameStamp = (a: SyncStamp, b: SyncStamp): boolean =>
  a.updatedAt === b.updatedAt && a.updatedBy === b.updatedBy;

export const toSyncRecord = (record: LooseRecord): SyncRecord => ({
  ...record,
  ...stampOf(record),
  deleted: record.deleted === true,
});

export const tombstoneToRecord = (tombstone: Tombstone): SyncRecord => ({
  id: tombstone.id,
  updatedAt: tombstone.updatedAt,
  updatedBy: tombstone.updatedBy,
  deleted: true,
});

export const toStoredRecord = (record: SyncRecord): Omit<SyncRecord, 'deleted'> =>
  Object.fromEntries(Object.entries(record).filter(([field]) => field !== 'deleted')) as Omit<SyncRecord, 'deleted'>;

export const isLooseRecord = (value: unknown): value is LooseRecord =>
  !!value && typeof value === 'object' && typeof (value as { id?: unknown }).id === 'string';
