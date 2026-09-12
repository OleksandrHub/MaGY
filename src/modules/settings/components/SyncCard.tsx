import React, { useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import {
  useSyncStore,
  getDeviceName,
  setDeviceName,
  sumCounts,
  buildLocalPayload,
  type SyncSnapshotMeta,
  type SyncCounts,
} from '@/store/useSyncStore';
import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { formatDateTime24 } from '@/lib/formatDateTime';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { COUNT_LABELS } from '../constants';
import type { LocalSummary } from '../types';

/** 🔄 Sync Engine — push/pull device data with manual conflict resolution. */
export const SyncCard: React.FC = () => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const authUser = useAuthStore((state) => state.user);
  const { available, ready, snapshots, pushing, pulling, merging, push, pull, merge, deleteSnapshot } = useSyncStore();

  const [deviceName, setDeviceNameDraft] = useState(getDeviceName());
  const [confirmSnapshot, setConfirmSnapshot] = useState<SyncSnapshotMeta | null>(null);
  const [pullingId, setPullingId] = useState<string | null>(null);

  /** The snapshot about to be restored vs this device's data — for the dialog. */
  const [compare, setCompare] = useState<{
    snapshot: SyncSnapshotMeta;
    local: LocalSummary;
  } | null>(null);

  const handlePush = async () => {
    setDeviceName(deviceName);
    await push();
  };

  /** Opens the restore dialog and computes the local vs snapshot comparison. */
  const openRestore = async (snapshot: SyncSnapshotMeta) => {
    setConfirmSnapshot(snapshot);
    try {
      const payload = await buildLocalPayload();
      const counts = {
        tasks: payload.tasks.length,
        projects: payload.projects.length,
        notes: payload.notes.length,
        goals: payload.goals.length,
        wallets: payload.wallets.length,
        transactions: payload.transactions.length,
        taxEntries: payload.taxEntries.length,
      };
      setCompare({ snapshot, local: { counts, total: sumCounts(counts) } });
    } catch {
      setCompare(null);
    }
  };

  const handlePull = async () => {
    if (!confirmSnapshot) return;
    const id = confirmSnapshot.id;
    setConfirmSnapshot(null);
    setCompare(null);
    setPullingId(id);
    await pull(id);
    setPullingId(null);
  };

  const handleDelete = async (snapshot: SyncSnapshotMeta) => {
    if (!confirm(t('sync.deleteConfirm'))) return;
    await deleteSnapshot(snapshot.id);
  };

  const handleMerge = async (snapshot: SyncSnapshotMeta) => {
    if (!confirm(t('sync.mergeConfirm'))) return;
    await merge(snapshot.id);
  };

  /** Whether the snapshot differs enough to be a real conflict. */
  const isConflict = compare
    ? sumCounts(compare.snapshot.counts) !== compare.local.total
    : false;

  /** Renders a count list with colored values (snapshot or local). */
  const renderCounts = (counts: SyncCounts | null | undefined) => (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1">
      {COUNT_LABELS.map(({ key, labelKey }) => (
        <div key={key} className="flex items-center justify-between gap-2">
          <span className="text-xs text-magy-muted">{t(labelKey)}</span>
          <span className="text-sm font-bold text-magy-lime-text">
            {counts?.[key] ?? 0}
          </span>
        </div>
      ))}
    </div>
  );

  if (!authUser) return null;

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text">
          {t('settings.sync.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-xs text-magy-muted">{t('settings.sync.description')}</p>

        {/* Device name */}
        <div>
          <label className="text-xs text-magy-muted mb-1 block">
            {t('settings.sync.deviceLabel')}
          </label>
          <div className="flex gap-2">
            <Input
              value={deviceName}
              onChange={(e) => setDeviceNameDraft(e.target.value)}
              onBlur={() => setDeviceName(deviceName)}
              className="bg-magy-surface-2 border-magy-border text-magy-text max-w-sm"
            />
            <Button
              onClick={handlePush}
              disabled={pushing || !available}
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold shrink-0"
            >
              {pushing ? '…' : t('settings.sync.push')}
            </Button>
          </div>
        </div>

        {!available && ready && (
          <p className="text-xs text-magy-error-text">{t('sync.unavailable')}</p>
        )}

        {/* Snapshots */}
        <div className="flex flex-col gap-2">
          {!ready ? (
            <p className="text-xs text-magy-muted">{t('settings.sync.loading')}</p>
          ) : snapshots.length === 0 ? (
            <p className="text-xs text-magy-muted">{t('settings.sync.empty')}</p>
          ) : (
            snapshots.map((snapshot) => (
              <div
                key={snapshot.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-magy-surface-2 border border-magy-border px-3 py-2"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-bold text-magy-text truncate">
                    {snapshot.deviceName}
                  </span>
                  <span className="text-xs text-magy-muted">
                    {snapshot.pushedAt ? formatDateTime24(new Date(snapshot.pushedAt), language) : ''}
                    {' · '}
                    {t('settings.sync.items', { count: sumCounts(snapshot.counts) })}
                  </span>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={merging}
                    onClick={() => void handleMerge(snapshot)}
                    className="text-magy-lime-text hover:text-magy-lime-text"
                  >
                    {merging ? '…' : t('settings.sync.merge')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pulling}
                    onClick={() => void openRestore(snapshot)}
                    className="text-magy-teal-text hover:text-magy-teal-text"
                  >
                    {t('settings.sync.restore')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void handleDelete(snapshot)}
                    className="text-magy-error-text hover:text-magy-error-text"
                  >
                    {t('settings.sync.delete')}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>

      {/* Restore dialog: the user explicitly chooses which device's data to keep */}
      <Dialog open={!!confirmSnapshot} onOpenChange={(open) => !open && setConfirmSnapshot(null)}>
        <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-magy-teal-text">
              {t('settings.sync.restoreTitle', {
                device: confirmSnapshot?.deviceName ?? '',
              })}
            </DialogTitle>
          </DialogHeader>

          {isConflict && (
            <div className="rounded-lg border border-magy-warning-text/40 bg-magy-warning-text/10 px-3 py-2 text-xs text-magy-warning-text">
              {t('settings.sync.conflictHint', {
                local: compare?.local.total ?? 0,
                remote: compare?.snapshot ? sumCounts(compare.snapshot.counts) : 0,
              })}
            </div>
          )}

          <p className="text-sm text-magy-muted">{t('settings.sync.restoreText')}</p>

          {compare && (
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold text-magy-violet-text">
                  {t('settings.sync.thisDevice')}
                </span>
                {renderCounts(compare.local.counts)}
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold text-magy-lime-text">
                  {t('settings.sync.snapshot')}
                </span>
                {renderCounts(compare.snapshot.counts)}
              </div>
            </div>
          )}

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setConfirmSnapshot(null);
                setCompare(null);
              }}
              className="text-magy-muted hover:text-magy-text"
            >
              {t('delete.cancel')}
            </Button>
            <Button
              type="button"
              disabled={pullingId === confirmSnapshot?.id}
              onClick={() => void handlePull()}
              className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold"
            >
              {pullingId === confirmSnapshot?.id ? '…' : t('settings.sync.restoreButton')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
