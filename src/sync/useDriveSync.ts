import { useShallow } from 'zustand/react/shallow';
import { connectDrive, runDriveSync } from './runner';
import { SyncMode } from './types';
import { useDriveSyncStore } from './useDriveSyncStore';

const connect = () => void connectDrive();

const pull = () => void runDriveSync(SyncMode.Pull);

const push = () => void runDriveSync(SyncMode.Push);

export const useDriveSync = () => {
  const state = useDriveSyncStore(
    useShallow(({ status, errorCode, pending, lastSyncedAt, lastResult }) => ({
      status,
      errorCode,
      pending,
      lastSyncedAt,
      lastResult,
    }))
  );
  return { ...state, connect, pull, push };
};
