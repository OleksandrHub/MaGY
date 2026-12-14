import React, { useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import {
  useSyncStore,
  getDeviceName,
  setDeviceName,
  sumCounts,
  buildLocalPayload,
  usedBytes,
  quotaRatio,
  isQuotaWarning,
  SNAPSHOT_RETENTION,
  type SyncSnapshotMeta,
} from '@/store/useSyncStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DriveSyncControls } from '@/components/DriveSyncControls';
import { LOCAL_TABLE_NAMES, type LocalTableName } from '@/lib/db';
import { isDriveSyncConfigured } from '@/sync/googleAuth';
import { useDriveSync } from '@/sync/useDriveSync';
import { CARD_CLASS, INPUT_CLASS } from '../types';
import type { LocalSummary } from '../types';
import { BUSY_LABEL } from '@/utils/ui';
import { formatBytes, formatPercent } from '@/utils/format';
import { SnapshotRestoreDialog } from './SnapshotRestoreDialog';
import { SnapshotRow } from './SnapshotRow';

const summarizeLocal = async (): Promise<LocalSummary> => {
  const payload = await buildLocalPayload();
  const counts = Object.fromEntries(LOCAL_TABLE_NAMES.map((name) => [name, payload[name].length])) as Record<LocalTableName, number>;
  return { counts, total: sumCounts(counts) };
};

export const SyncCard: React.FC = () => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const { available, ready, snapshots, pushing, pulling, push, pull, deleteSnapshot } = useSyncStore();
  const drive = useDriveSync();

  const [deviceName, setDeviceNameDraft] = useState(getDeviceName());
  const [confirmSnapshot, setConfirmSnapshot] = useState<SyncSnapshotMeta | null>(null);
  const [pullingId, setPullingId] = useState<string | null>(null);
  const [restoreTables, setRestoreTables] = useState<LocalTableName[]>(LOCAL_TABLE_NAMES);
  const [localSummary, setLocalSummary] = useState<LocalSummary | null>(null);

  const driveConfigured = isDriveSyncConfigured();
  const quotaWarning = isQuotaWarning(snapshots);

  const handlePush = async () => {
    setDeviceName(deviceName);
    await push();
  };

  const openRestore = async (snapshot: SyncSnapshotMeta) => {
    setConfirmSnapshot(snapshot);
    setRestoreTables(LOCAL_TABLE_NAMES);
    setLocalSummary(await summarizeLocal().catch(() => null));
  };

  const closeRestore = () => {
    setConfirmSnapshot(null);
    setLocalSummary(null);
  };

  const handlePull = async () => {
    if (!confirmSnapshot) return;
    const id = confirmSnapshot.id;
    closeRestore();
    setPullingId(id);
    await pull(id, restoreTables);
    setPullingId(null);
  };

  const handleDelete = async (snapshot: SyncSnapshotMeta) => {
    if (!confirm(t('sync.deleteConfirm'))) return;
    await deleteSnapshot(snapshot.id);
  };

  const toggleRestoreTable = (name: LocalTableName) =>
    setRestoreTables((current) =>
      current.includes(name) ? current.filter((table) => table !== name) : [...current, name]
    );

  if (!authUser && !driveConfigured) return null;

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text">{t('settings.sync.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-xs text-magy-muted">
          {t(driveConfigured ? 'settings.sync.driveDescription' : 'settings.sync.description')}
        </p>

        {driveConfigured && (
          <DriveSyncControls
            status={drive.status}
            errorCode={drive.errorCode}
            pending={drive.pending}
            lastSyncedAt={drive.lastSyncedAt}
            onConnect={drive.connect}
            onSyncNow={drive.syncNow}
          />
        )}

        {!driveConfigured && (
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('settings.sync.deviceLabel')}</label>
            <div className="flex gap-2">
              <Input
                value={deviceName}
                onChange={(e) => setDeviceNameDraft(e.target.value)}
                onBlur={() => setDeviceName(deviceName)}
                className={`${INPUT_CLASS} max-w-sm`}
              />
              <Button
                onClick={handlePush}
                disabled={pushing || !available}
                className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold shrink-0"
              >
                {pushing ? BUSY_LABEL : t('settings.sync.push')}
              </Button>
            </div>
          </div>
        )}

        {authUser && (
          <>
            {driveConfigured && (
              <p className="text-sm font-bold text-magy-text">{t('settings.sync.legacyTitle')}</p>
            )}

            {!available && ready && <p className="text-xs text-magy-error-text">{t('sync.unavailable')}</p>}

            {ready && snapshots.length > 0 && (
              <div
                className={`rounded-lg border px-3 py-2 ${
                  quotaWarning ? 'border-magy-warning/50 bg-magy-warning/10' : 'border-magy-border bg-magy-surface-2'
                }`}
              >
                <p className={`text-xs ${quotaWarning ? 'text-magy-warning-text' : 'text-magy-muted'}`}>
                  {t('settings.sync.usage', {
                    used: formatBytes(usedBytes(snapshots)),
                    percent: formatPercent(quotaRatio(snapshots)),
                  })}
                </p>
                <p className="text-xs text-magy-muted mt-0.5">
                  {t('settings.sync.retention', { count: SNAPSHOT_RETENTION })}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2">
              {!ready ? (
                <p className="text-xs text-magy-muted">{t('settings.sync.loading')}</p>
              ) : snapshots.length === 0 ? (
                <p className="text-xs text-magy-muted">
                  {t(driveConfigured ? 'settings.sync.legacyEmpty' : 'settings.sync.empty')}
                </p>
              ) : (
                snapshots.map((snapshot) => (
                  <SnapshotRow
                    key={snapshot.id}
                    snapshot={snapshot}
                    restoreDisabled={pulling}
                    onRestore={(target) => void openRestore(target)}
                    onDelete={(target) => void handleDelete(target)}
                  />
                ))
              )}
            </div>
          </>
        )}
      </CardContent>

      {confirmSnapshot && (
        <SnapshotRestoreDialog
          snapshot={confirmSnapshot}
          local={localSummary}
          tables={restoreTables}
          fullRestore={restoreTables.length === LOCAL_TABLE_NAMES.length}
          busy={pullingId === confirmSnapshot.id}
          onToggleTable={toggleRestoreTable}
          onCancel={closeRestore}
          onConfirm={() => void handlePull()}
        />
      )}
    </Card>
  );
};
