import { DriveSyncErrorCode, DriveSyncStatus } from './types';

const ERROR_KEYS: Record<DriveSyncErrorCode, string> = {
  [DriveSyncErrorCode.TooNew]: 'sync.drive.error.tooNew',
  [DriveSyncErrorCode.Invalid]: 'sync.drive.error.invalid',
  [DriveSyncErrorCode.Conflict]: 'sync.drive.error.conflict',
  [DriveSyncErrorCode.ForeignAccount]: 'sync.drive.error.foreignAccount',
  [DriveSyncErrorCode.PopupBlocked]: 'sync.drive.error.popupBlocked',
  [DriveSyncErrorCode.ConnectFailed]: 'sync.drive.error.connectFailed',
  [DriveSyncErrorCode.Unknown]: 'sync.error',
};

type DisplayedStatus = Exclude<DriveSyncStatus, typeof DriveSyncStatus.Error | typeof DriveSyncStatus.Disabled>;

const STATUS_KEYS: Record<DisplayedStatus, string> = {
  [DriveSyncStatus.NeedsLogin]: 'sync.drive.status.needsLogin',
  [DriveSyncStatus.Idle]: 'sync.drive.status.idle',
  [DriveSyncStatus.Syncing]: 'sync.drive.status.syncing',
  [DriveSyncStatus.Offline]: 'sync.drive.status.offline',
};

export const isSyncPaused = (
  status: DriveSyncStatus,
  errorCode: DriveSyncErrorCode | null,
  lastSyncedAt: string | null
): boolean => status === DriveSyncStatus.NeedsLogin && !errorCode && lastSyncedAt !== null;

export const statusMessageKey = (
  status: DriveSyncStatus,
  errorCode: DriveSyncErrorCode | null,
  pending: boolean,
  lastSyncedAt: string | null
): string => {
  if (status === DriveSyncStatus.NeedsLogin && errorCode) return ERROR_KEYS[errorCode];
  if (isSyncPaused(status, errorCode, lastSyncedAt)) return 'sync.drive.status.paused';
  if (status === DriveSyncStatus.Error || status === DriveSyncStatus.Disabled) {
    return ERROR_KEYS[errorCode ?? DriveSyncErrorCode.Unknown];
  }
  if (status === DriveSyncStatus.Idle && pending) return 'sync.drive.status.pending';
  if (status === DriveSyncStatus.Idle && !lastSyncedAt) return 'sync.drive.status.never';
  return STATUS_KEYS[status];
};

export const needsAttention = (status: DriveSyncStatus, pending: boolean, reloadSuggested: boolean): boolean =>
  reloadSuggested ||
  status === DriveSyncStatus.NeedsLogin ||
  status === DriveSyncStatus.Error ||
  (status === DriveSyncStatus.Offline && pending);
