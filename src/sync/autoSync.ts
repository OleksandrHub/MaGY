import { subscribeSyncMarkers } from '@/lib/syncMarkers';
import { runDriveSync } from './runner';
import { hasUnsyncedChanges } from './syncEngine';
import {
  AUTO_PULL_INTERVAL_MS,
  AUTO_PULL_MIN_INTERVAL_MS,
  AUTO_PUSH_DEBOUNCE_MS,
  AUTO_PUSH_MIN_INTERVAL_MS,
  DriveSyncStatus,
  SyncMode,
} from './types';
import { useDriveSyncStore } from './useDriveSyncStore';

const RUNNABLE_STATUSES: DriveSyncStatus[] = [DriveSyncStatus.Idle, DriveSyncStatus.Offline];

const QUIET = { onlyIfChanged: true, quiet: true } as const;

export const startAutoSync = (): (() => void) => {
  let pushTimer: ReturnType<typeof setTimeout> | undefined;
  let lastPushAt = 0;
  let lastPullAt = 0;

  const canRun = () => {
    const { autoSync, status } = useDriveSyncStore.getState();
    return autoSync && RUNNABLE_STATUSES.includes(status) && navigator.onLine;
  };

  const pullNow = async (respectThrottle: boolean) => {
    if (!canRun()) return;
    if (respectThrottle && Date.now() - lastPullAt < AUTO_PULL_MIN_INTERVAL_MS) return;
    lastPullAt = Date.now();
    await runDriveSync(SyncMode.Pull, QUIET);
  };

  const pushNow = async () => {
    clearTimeout(pushTimer);
    if (!canRun() || !hasUnsyncedChanges()) return;
    await pullNow(false);
    if (!hasUnsyncedChanges()) return;
    lastPushAt = Date.now();
    await runDriveSync(SyncMode.Push, QUIET);
  };

  const schedulePush = () => {
    clearTimeout(pushTimer);
    if (!useDriveSyncStore.getState().autoSync || !hasUnsyncedChanges()) return;
    const wait = Math.max(AUTO_PUSH_DEBOUNCE_MS, lastPushAt + AUTO_PUSH_MIN_INTERVAL_MS - Date.now());
    pushTimer = setTimeout(() => void pushNow(), wait);
  };

  const handleVisibility = () => {
    if (document.visibilityState === 'hidden') return void pushNow();
    void pullNow(true);
    schedulePush();
  };

  const handleOnline = () => {
    void pullNow(true);
    schedulePush();
  };

  const pullTimer = setInterval(() => {
    if (document.visibilityState === 'visible') void pullNow(true);
  }, AUTO_PULL_INTERVAL_MS);

  const unsubscribeMarkers = subscribeSyncMarkers(schedulePush);
  const unsubscribeStore = useDriveSyncStore.subscribe((state, previous) => {
    if (state.autoSync && !previous.autoSync) {
      void pullNow(false);
      schedulePush();
    }
    if (!state.autoSync) clearTimeout(pushTimer);
  });
  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('online', handleOnline);
  void pullNow(false);
  schedulePush();

  return () => {
    clearTimeout(pushTimer);
    clearInterval(pullTimer);
    unsubscribeMarkers();
    unsubscribeStore();
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('online', handleOnline);
  };
};
