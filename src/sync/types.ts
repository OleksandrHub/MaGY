import type { LocalTableName } from '@/lib/db';

export type SyncField = (typeof SYNC_FIELDS)[number];

export type SyncSnapshotErrorCode = (typeof SyncSnapshotErrorCode)[keyof typeof SyncSnapshotErrorCode];

export interface SyncStamp {
  updatedAt: string;
  updatedBy: string;
}

export interface SyncRecord extends SyncStamp {
  id: string;
  deleted: boolean;
  [field: string]: unknown;
}

export type SyncCollections = Record<string, SyncRecord[]>;

export interface SyncSnapshot {
  schema: typeof SYNC_SCHEMA;
  version: number;
  exportedAt: string;
  collections: SyncCollections;
  appliedInbox: string[];
}

export interface Tombstone extends SyncStamp {
  key: string;
  table: LocalTableName;
  id: string;
}

export interface ConfigStamp extends SyncStamp {
  hash: string;
}

export type ConfigStamps = Record<string, ConfigStamp>;

export interface ApplyResult {
  changedTables: LocalTableName[];
  changedConfigKeys: string[];
}

export interface LegacySyncPayload {
  app: typeof SYNC_SCHEMA;
  version: typeof LEGACY_PAYLOAD_VERSION;
  config?: Record<string, string>;
  [table: string]: unknown;
}

export const SYNC_SCHEMA = 'magy-sync';

export const SYNC_FILE_VERSION = 1;

export const LEGACY_PAYLOAD_VERSION = 2;

export const SYNC_FIELDS = ['updatedAt', 'updatedBy', 'deleted'] as const;

export const LEGACY_UPDATED_AT = new Date(0).toISOString();

export const LEGACY_DEVICE = 'legacy';

export const CONFIG_COLLECTION = 'config';

export const DEVICE_ID_KEY = 'magy-device-id';

export const DEVICE_ID_PREFIX = 'web-';

export const CONFIG_STAMPS_KEY = 'magy-sync-config-stamps';

export const APPLIED_INBOX_KEY = 'magy-sync-applied-inbox';

export const SyncSnapshotErrorCode = {
  Invalid: 'invalid',
  TooNew: 'too-new',
} as const;
