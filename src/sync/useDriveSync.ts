import { useShallow } from 'zustand/react/shallow';
import { connectDrive, runDriveSync } from './runner';
import { useDriveSyncStore } from './useDriveSyncStore';

const connect = () => void connectDrive();

const syncNow = () => void runDriveSync();

export const useDriveSync = () => {
  const state = useDriveSyncStore(
    useShallow(({ status, errorCode, pending, lastSyncedAt, reloadSuggested }) => ({
      status,
      errorCode,
      pending,
      lastSyncedAt,
      reloadSuggested,
    }))
  );
  return { ...state, connect, syncNow };
};
