import { create } from 'zustand';
import { isDriveSyncConfigured, validToken } from './googleAuth';
import { DRIVE_LAST_SYNCED_KEY, DriveSyncStatus, type DriveSyncStoreState } from './types';

const initialStatus = (): DriveSyncStatus => {
  if (!isDriveSyncConfigured()) return DriveSyncStatus.Disabled;
  return validToken() ? DriveSyncStatus.Idle : DriveSyncStatus.NeedsLogin;
};

export const useDriveSyncStore = create<DriveSyncStoreState>((set) => ({
  status: initialStatus(),
  errorCode: null,
  pending: false,
  lastSyncedAt: localStorage.getItem(DRIVE_LAST_SYNCED_KEY),
  reloadSuggested: false,

  setStatus: (status, errorCode = null) => set({ status, errorCode }),

  setPending: (pending) => set({ pending }),

  markSynced: (at, reloadSuggested) => {
    localStorage.setItem(DRIVE_LAST_SYNCED_KEY, at);
    set((state) => ({
      status: DriveSyncStatus.Idle,
      errorCode: null,
      lastSyncedAt: at,
      reloadSuggested: state.reloadSuggested || reloadSuggested,
    }));
  },
}));
