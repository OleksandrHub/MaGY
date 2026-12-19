import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useT } from '@/i18n/useI18nStore';
import type { LocalTableName } from '@/lib/db';
import type { SyncSnapshotMeta } from '@/sync/types';
import { listBackups, trimBackups } from '@/sync/backups';
import { validToken } from '@/sync/googleAuth';
import { restoreSnapshot } from '@/sync/restore';
import { createManualBackup, deleteBackup, readBackup } from '@/sync/syncEngine';
import { useDriveSyncStore } from '@/sync/useDriveSyncStore';

const fetchBackups = async (): Promise<SyncSnapshotMeta[]> => {
  const token = validToken();
  if (!token) return [];
  await trimBackups(token);
  return listBackups(token);
};

export const useDriveBackups = () => {
  const t = useT();
  const lastSyncedAt = useDriveSyncStore((state) => state.lastSyncedAt);
  const [backups, setBackups] = useState<SyncSnapshotMeta[] | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => fetchBackups().then(setBackups).catch(() => setBackups([])), []);

  useEffect(() => {
    void refresh();
  }, [refresh, lastSyncedAt]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
      await refresh();
      return true;
    } catch {
      toast.error(t('sync.error'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const create = (label: string) => run(() => createManualBackup(label));

  const remove = (id: string) => run(() => deleteBackup(id));

  const restore = (id: string, tables: LocalTableName[]) =>
    run(async () => {
      const source = await readBackup(id);
      await createManualBackup();
      await restoreSnapshot(source, tables);
      window.location.reload();
    });

  return { backups, busy, create, remove, restore };
};
