import { getDatabaseOwnerUid } from '@/lib/db';
import { useAuthStore } from '@/store/useAuthStore';
import { announceChanges } from './announceChanges';
import { DriveApiError } from './driveApi';
import { readDriveHint, rememberDriveAccount } from './driveHint';
import { ForeignDriveError } from './driveOwner';
import { clearToken, isDriveSyncConfigured, requestToken, validToken } from './googleAuth';
import { refreshConfig } from './refreshConfig';
import { refreshStores } from './refreshStores';
import { SyncSnapshotError } from './snapshot';
import { DriveSyncConflictError, hasUnsyncedChanges, syncNow } from './syncEngine';
import { useDriveSyncStore } from './useDriveSyncStore';
import {
  DriveSyncErrorCode,
  DriveSyncStatus,
  HttpStatus,
  POPUP_BLOCKED_ERROR,
  SyncMode,
  type ApplyResult,
  type SyncRunOptions,
} from './types';

let inFlight = 0;

const isNetworkFailure = (error: unknown) => error instanceof TypeError || !navigator.onLine;

const reportFailure = (error: unknown) => {
  const { setStatus } = useDriveSyncStore.getState();
  if (error instanceof DriveApiError && error.status === HttpStatus.Unauthorized) {
    clearToken();
    setStatus(DriveSyncStatus.NeedsLogin);
  } else if (error instanceof ForeignDriveError) {
    clearToken();
    useDriveSyncStore.getState().setStatus(DriveSyncStatus.NeedsLogin, DriveSyncErrorCode.ForeignAccount);
  } else if (error instanceof SyncSnapshotError) {
    setStatus(DriveSyncStatus.Error, error.code);
  } else if (error instanceof DriveSyncConflictError) {
    setStatus(DriveSyncStatus.Error, DriveSyncErrorCode.Conflict);
  } else if (isNetworkFailure(error)) {
    setStatus(DriveSyncStatus.Offline);
  } else {
    setStatus(DriveSyncStatus.Error, DriveSyncErrorCode.Unknown);
  }
};

const rememberResult = (mode: SyncMode, result: ApplyResult): void => {
  const settings = mode === SyncMode.Push ? result.pushedSettings : result.changedConfigKeys.length;
  const records = Object.values(result.recordCounts).reduce((sum, count) => sum + count, 0);
  if (records + settings === 0) return;
  useDriveSyncStore
    .getState()
    .setLastResult({ mode, at: new Date().toISOString(), counts: result.recordCounts, settings });
};

export const updatePending = (): void => useDriveSyncStore.getState().setPending(hasUnsyncedChanges());

export const runDriveSync = async (mode: SyncMode, options: SyncRunOptions = {}): Promise<void> => {
  const { setStatus, markSynced } = useDriveSyncStore.getState();
  if (!useAuthStore.getState().user || !isDriveSyncConfigured()) return setStatus(DriveSyncStatus.Disabled);
  if (getDatabaseOwnerUid() !== useAuthStore.getState().user?.uid) return;
  if (!validToken()) return setStatus(DriveSyncStatus.NeedsLogin, useDriveSyncStore.getState().errorCode);
  if (!navigator.onLine) return setStatus(DriveSyncStatus.Offline);

  inFlight += 1;
  setStatus(DriveSyncStatus.Syncing);
  try {
    const result = await syncNow(mode, options);
    await refreshConfig(result.changedConfigKeys);
    await refreshStores(result.changedTables);
    announceChanges(mode, result, options);
    rememberResult(mode, result);
    if (inFlight === 1) markSynced(new Date().toISOString());
  } catch (error) {
    reportFailure(error);
  } finally {
    inFlight -= 1;
    updatePending();
  }
};

export const connectDrive = async (): Promise<void> => {
  try {
    const isForeign = useDriveSyncStore.getState().errorCode === DriveSyncErrorCode.ForeignAccount;
    const uid = useAuthStore.getState().user?.uid;
    const hint = uid && !isForeign ? readDriveHint(uid) : undefined;
    const token = await requestToken(isForeign ? 'select_account' : '', hint);
    if (uid) void rememberDriveAccount(token, uid);
  } catch (error) {
    const isBlocked = error instanceof Error && error.message === POPUP_BLOCKED_ERROR;
    useDriveSyncStore
      .getState()
      .setStatus(DriveSyncStatus.NeedsLogin, isBlocked ? DriveSyncErrorCode.PopupBlocked : DriveSyncErrorCode.ConnectFailed);
    return;
  }
  useDriveSyncStore.getState().setStatus(DriveSyncStatus.Idle);
};
