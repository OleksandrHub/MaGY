import { useEffect } from 'react';
import { subscribeSyncMarkers } from '@/lib/syncMarkers';
import { isDriveSyncConfigured, loadGoogleIdentity } from './googleAuth';
import { updatePending } from './runner';

export const useDriveSyncWatch = (): void => {
  useEffect(() => {
    if (!isDriveSyncConfigured()) return;
    loadGoogleIdentity().catch(() => undefined);
    updatePending();
    return subscribeSyncMarkers(updatePending);
  }, []);
};
