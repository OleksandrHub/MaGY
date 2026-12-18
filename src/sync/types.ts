import type { LocalTableName } from '@/lib/db';

export type SyncField = (typeof SYNC_FIELDS)[number];

export type SyncSnapshotErrorCode = (typeof SyncSnapshotErrorCode)[keyof typeof SyncSnapshotErrorCode];

export type DriveSyncStatus = (typeof DriveSyncStatus)[keyof typeof DriveSyncStatus];

export type DriveSyncErrorCode = (typeof DriveSyncErrorCode)[keyof typeof DriveSyncErrorCode];

export type SyncCounts = Record<LocalTableName, number>;

export interface SyncSnapshotMeta {
  id: string;
  deviceName: string;
  pushedAt: string;
  counts: SyncCounts;
  totalBytes: number;
}

export interface SyncMarkers {
  localChangeAt: number;
}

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

export type RecordCounts = Partial<Record<LocalTableName, number>>;

export interface ApplyResult {
  changedTables: LocalTableName[];
  changedConfigKeys: string[];
  recordCounts: RecordCounts;
  pushedSettings: number;
}

export interface DriveLastResult {
  mode: SyncMode;
  at: string;
  counts: RecordCounts;
  settings: number;
}

export interface LegacySyncPayload {
  app: typeof SYNC_SCHEMA;
  version: typeof LEGACY_PAYLOAD_VERSION;
  config?: Record<string, string>;
  [table: string]: unknown;
}

export interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  error?: string;
  error_description?: string;
}

export interface GoogleTokenClientConfig {
  client_id: string;
  scope: string;
  login_hint?: string;
  callback: (response: GoogleTokenResponse) => void;
  error_callback?: (error: { type: string }) => void;
}

export interface GoogleTokenClient {
  requestAccessToken: (options?: { prompt?: string }) => void;
}

export interface GoogleIdentityServices {
  accounts: {
    oauth2: {
      initTokenClient: (config: GoogleTokenClientConfig) => GoogleTokenClient;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityServices;
  }
}

export interface StoredToken {
  value: string;
  expiresAt: number;
}

export interface DriveFileMeta {
  id: string;
  version: string;
}

export interface DriveSyncState {
  fileId: string;
  syncedChangeAt: number;
  remoteVersion: string;
}

export interface SyncRunOptions {
  onlyIfChanged?: boolean;
  quiet?: boolean;
}

export interface DriveSyncStoreState {
  status: DriveSyncStatus;
  errorCode: DriveSyncErrorCode | null;
  pending: boolean;
  lastSyncedAt: string | null;
  autoSync: boolean;
  lastResult: DriveLastResult | null;
  nextPushAt: number | null;
  setNextPushAt: (at: number | null) => void;
  setLastResult: (result: DriveLastResult) => void;
  setAutoSync: (enabled: boolean) => void;
  setStatus: (status: DriveSyncStatus, errorCode?: DriveSyncErrorCode | null) => void;
  setPending: (pending: boolean) => void;
  markSynced: (at: string) => void;
}

export const SYNC_SCHEMA = 'magy-sync';

export const SYNC_FILE_VERSION = 1;

export const LEGACY_PAYLOAD_VERSION = 2;

export const SYNC_FIELDS = ['updatedAt', 'updatedBy', 'deleted'] as const;

export const LEGACY_UPDATED_AT = new Date(0).toISOString();

export const LEGACY_DEVICE = 'legacy';

export const CONFIG_COLLECTION = 'config';

export const DEVICE_NAME_KEY = 'magy-device-name';

export const DEVICE_ID_KEY = 'magy-device-id';

export const DEVICE_ID_PREFIX = 'web-';

export const CONFIG_STAMPS_KEY = 'magy-sync-config-stamps';

export const APPLIED_INBOX_KEY = 'magy-sync-applied-inbox';

export const SyncSnapshotErrorCode = {
  Invalid: 'invalid',
  TooNew: 'too-new',
} as const;

export const DATA_FILE_NAME = 'magy-data.json';

export const DATA_FILE_MIME = 'application/json';

export const SCHEDULE_FILE_NAME = 'magy-schedule.json';

export const SCHEDULE_SCHEMA = 'magy-schedule';

export const SCHEDULE_STATE_KEY_PREFIX = 'magy-drive-schedule-';

export const SCHEDULE_PAST_DAYS = 7;

export const SCHEDULE_FUTURE_DAYS = 60;

export const SCHEDULE_STEPS_PAST_DAYS = 1;

export const SCHEDULE_STEPS_FUTURE_DAYS = 7;

export const ScheduleTaskState = {
  Todo: 'todo',
  InProgress: 'in_progress',
  Done: 'done',
  Skipped: 'skipped',
} as const;

export type ScheduleTaskState = (typeof ScheduleTaskState)[keyof typeof ScheduleTaskState];

export interface ScheduleStep {
  title: string;
  done: boolean;
}

export interface ScheduleTask {
  title: string;
  time?: string;
  minutes?: number;
  actualMinutes?: number;
  overdue?: boolean;
  stepsDone?: number;
  stepsTotal?: number;
  steps?: ScheduleStep[];
  priority: string;
  importance?: number;
  state: ScheduleTaskState;
  type: string;
  project?: string;
  rest?: boolean;
}

export interface ScheduleDay {
  date: string;
  weekday: string;
  tasks: ScheduleTask[];
}

export interface ScheduleExport {
  schema: typeof SCHEDULE_SCHEMA;
  generatedAt: string;
  from: string;
  to: string;
  days: ScheduleDay[];
  unscheduled: ScheduleTask[];
}

export interface ScheduleExportState {
  fileId: string;
  hash: string;
}

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

export const GOOGLE_IDENTITY_SCRIPT = 'https://accounts.google.com/gsi/client';

export const DRIVE_API = 'https://www.googleapis.com/drive/v3';

export const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';

export const POPUP_BLOCKED_ERROR = 'popup_failed_to_open';

export const DRIVE_TOKEN_KEY = 'magy-drive-token';

export const DRIVE_OWNER_KEY_PREFIX = 'magy-drive-owner-';

export const DRIVE_HINT_KEY_PREFIX = 'magy-drive-hint-';

export const DRIVE_STATE_KEY_PREFIX = 'magy-drive-sync-';

export const DRIVE_LAST_SYNCED_KEY = 'magy-drive-last-synced';

export const DRIVE_AUTO_SYNC_KEY = 'magy-drive-auto-sync';

export const DRIVE_LAST_RESULT_KEY = 'magy-drive-last-result';

export const AUTO_PUSH_DEBOUNCE_MS = 10_000;

export const AUTO_PUSH_MIN_INTERVAL_MS = 60_000;

export const AUTO_PULL_MIN_INTERVAL_MS = 60_000;

export const AUTO_PULL_INTERVAL_MS = 600_000;

export const TOKEN_EXPIRY_MARGIN_MS = 60_000;

export const RATE_LIMIT_DELAYS_MS = [2_000, 4_000, 8_000] as const;

export const WRITE_ATTEMPTS = 3;

export const HttpStatus = {
  Unauthorized: 401,
  Forbidden: 403,
  NotFound: 404,
  TooManyRequests: 429,
} as const;

export const RATE_LIMIT_REASONS = ['rateLimitExceeded', 'userRateLimitExceeded'] as const;

export const DriveSyncStatus = {
  Disabled: 'disabled',
  NeedsLogin: 'needs-login',
  Idle: 'idle',
  Syncing: 'syncing',
  Offline: 'offline',
  Error: 'error',
} as const;

export const SyncMode = {
  Pull: 'pull',
  Push: 'push',
} as const;

export type SyncMode = (typeof SyncMode)[keyof typeof SyncMode];

export const DriveSyncErrorCode = {
  TooNew: 'too-new',
  Invalid: 'invalid',
  Conflict: 'conflict',
  ForeignAccount: 'foreign-account',
  PopupBlocked: 'popup-blocked',
  ConnectFailed: 'connect-failed',
  Unknown: 'unknown',
} as const;

export interface DriveBackupFile {
  id: string;
  createdTime: string;
  size?: string;
  appProperties?: Record<string, string>;
}

export const BACKUP_FILE_PREFIX = 'magy-backup-';

export const BACKUP_MARKER_KEY = 'magyBackup';

export const BACKUP_MARKER_VALUE = '1';

export const BACKUP_DEVICE_KEY = 'device';

export const BACKUP_DEVICE_MAX_LENGTH = 40;

export const BACKUP_LABEL_KEY = 'label';

export const BACKUP_LABEL_MAX_LENGTH = 35;

export const BACKUP_RETENTION = 5;

export const BACKUP_DAY_KEY_PREFIX = 'magy-drive-backup-day-';
