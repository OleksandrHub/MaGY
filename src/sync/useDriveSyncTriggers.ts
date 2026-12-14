import { useEffect } from 'react';
import { subscribeSyncMarkers } from '@/lib/syncMarkers';
import { isDriveSyncConfigured, loadGoogleIdentity } from './googleAuth';
import { runDriveSync, updatePending } from './runner';
import { hasUnsyncedChanges } from './syncEngine';
import { CHANGE_DEBOUNCE_MS, POLL_INTERVAL_MS } from './types';

const isVisible = () => document.visibilityState === 'visible';

const sync = () => void runDriveSync();

export const useDriveSyncTriggers = (): void => {
  useEffect(() => {
    if (!isDriveSyncConfigured()) return;
    let debounce: ReturnType<typeof setTimeout> | undefined;

    const onLocalChange = () => {
      updatePending();
      if (!hasUnsyncedChanges()) return;
      clearTimeout(debounce);
      debounce = setTimeout(sync, CHANGE_DEBOUNCE_MS);
    };
    const onVisibilityChange = () => {
      if (isVisible()) sync();
    };
    const onOnline = () => {
      if (hasUnsyncedChanges()) sync();
    };
    const onPoll = () => {
      if (isVisible()) sync();
    };

    loadGoogleIdentity().catch(() => undefined);
    updatePending();
    sync();
    const unsubscribe = subscribeSyncMarkers(onLocalChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('online', onOnline);
    const poll = setInterval(onPoll, POLL_INTERVAL_MS);

    return () => {
      clearTimeout(debounce);
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('online', onOnline);
      clearInterval(poll);
    };
  }, []);
};
