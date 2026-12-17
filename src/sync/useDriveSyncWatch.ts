import { useEffect } from 'react';
import { subscribeSyncMarkers } from '@/lib/syncMarkers';
import { isDriveSyncConfigured, loadGoogleIdentity } from './googleAuth';
import { startAutoSync } from './autoSync';
import { updatePending } from './runner';

export const useDriveSyncWatch = (): void => {
  useEffect(() => {
    if (!isDriveSyncConfigured()) return;
    loadGoogleIdentity().catch(() => undefined);
    updatePending();
    const unsubscribe = subscribeSyncMarkers(updatePending);
    const stopAutoSync = startAutoSync();
    return () => {
      unsubscribe();
      stopAutoSync();
    };
  }, []);
};
