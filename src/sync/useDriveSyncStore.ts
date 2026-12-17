import { create } from 'zustand';
import { isDriveSyncConfigured, validToken } from './googleAuth';
import { DRIVE_AUTO_SYNC_KEY, DRIVE_LAST_SYNCED_KEY, DriveSyncStatus, type DriveSyncStoreState } from './types';

const initialStatus = (): DriveSyncStatus => {
  if (!isDriveSyncConfigured()) return DriveSyncStatus.Disabled;
  return validToken() ? DriveSyncStatus.Idle : DriveSyncStatus.NeedsLogin;
};

export const useDriveSyncStore = create<DriveSyncStoreState>((set) => ({
  status: initialStatus(),
  errorCode: null,
  pending: false,
  lastSyncedAt: localStorage.getItem(DRIVE_LAST_SYNCED_KEY),
  autoSync: localStorage.getItem(DRIVE_AUTO_SYNC_KEY) === '1',

  setAutoSync: (enabled) => {
    localStorage.setItem(DRIVE_AUTO_SYNC_KEY, enabled ? '1' : '0');
    set({ autoSync: enabled });
  },

  setStatus: (status, errorCode = null) => set({ status, errorCode }),

  setPending: (pending) => set({ pending }),

  markSynced: (at) => {
    localStorage.setItem(DRIVE_LAST_SYNCED_KEY, at);
    set({ status: DriveSyncStatus.Idle, errorCode: null, lastSyncedAt: at });
  },
}));
