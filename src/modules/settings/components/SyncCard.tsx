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
import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { formatDateTime24 } from '@/lib/formatDateTime';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { LOCAL_TABLE_NAMES, type LocalTableName } from '@/lib/db';
import { COUNT_LABELS, CARD_CLASS, INPUT_CLASS } from '../types';
import type { LocalSummary } from '../types';
import { BUSY_LABEL } from '@/utils/ui';
import { formatBytes, formatPercent } from '@/utils/format';

// #region Component

export const SyncCard: React.FC = () => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const authUser = useAuthStore((state) => state.user);
  const { available, ready, snapshots, pushing, pulling, push, pull, deleteSnapshot } = useSyncStore();

  const [deviceName, setDeviceNameDraft] = useState(getDeviceName());
  const [confirmSnapshot, setConfirmSnapshot] = useState<SyncSnapshotMeta | null>(null);
  const [pullingId, setPullingId] = useState<string | null>(null);
  const [restoreTables, setRestoreTables] = useState<LocalTableName[]>(LOCAL_TABLE_NAMES);

  const [compare, setCompare] = useState<{
    snapshot: SyncSnapshotMeta;
    local: LocalSummary;
  } | null>(null);

  const handlePush = async () => {
    setDeviceName(deviceName);
    await push();
  };

  const openRestore = async (snapshot: SyncSnapshotMeta) => {
    setConfirmSnapshot(snapshot);
    setRestoreTables(LOCAL_TABLE_NAMES);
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
        budgetPlans: payload.budgetPlans.length,
        budgetCategories: payload.budgetCategories.length,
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

  const fullRestore = restoreTables.length === LOCAL_TABLE_NAMES.length;

  if (!authUser) return null;

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text">
          {t('settings.sync.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-xs text-magy-muted">{t('settings.sync.description')}</p>

        <div>
          <label className="text-xs text-magy-muted mb-1 block">
            {t('settings.sync.deviceLabel')}
          </label>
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

        {!available && ready && (
          <p className="text-xs text-magy-error-text">{t('sync.unavailable')}</p>
        )}

        {ready && snapshots.length > 0 && (
          <div
            className={`rounded-lg border px-3 py-2 ${
              isQuotaWarning(snapshots)
                ? 'border-magy-warning/50 bg-magy-warning/10'
                : 'border-magy-border bg-magy-surface-2'
            }`}
          >
            <p
              className={`text-xs ${
                isQuotaWarning(snapshots) ? 'text-magy-warning-text' : 'text-magy-muted'
              }`}
            >
              {t('settings.sync.usage', {
                used: formatBytes(usedBytes(snapshots)),
                percent: formatPercent(quotaRatio(snapshots)),
              })}
            </p>
            <p className="text-[11px] text-magy-muted mt-0.5">
              {t('settings.sync.retention', { count: SNAPSHOT_RETENTION })}
            </p>
          </div>
        )}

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

      <Dialog open={!!confirmSnapshot} onOpenChange={(open) => !open && setConfirmSnapshot(null)}>
        <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-magy-teal-text">
              {t('settings.sync.restoreTitle', {
                device: confirmSnapshot?.deviceName ?? '',
              })}
            </DialogTitle>
          </DialogHeader>

          <p className="text-sm text-magy-muted">
            {t(fullRestore ? 'settings.sync.restoreText' : 'settings.sync.restorePartialText')}
          </p>

          <div className="flex flex-col gap-1">
            <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 px-3 text-[11px] font-bold">
              <span className="text-magy-muted">{t('settings.sync.restorePick')}</span>
              <span className="text-magy-violet-text text-right">{t('settings.sync.thisDevice')}</span>
              <span className="text-magy-lime-text text-right">{t('settings.sync.snapshot')}</span>
            </div>
            {COUNT_LABELS.map(({ key, labelKey }) => (
              <label
                key={key}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 rounded-lg bg-magy-surface-2 px-3 py-1.5 cursor-pointer"
              >
                <span className="flex items-center gap-2 text-sm text-magy-text min-w-0">
                  <Checkbox
                    checked={restoreTables.includes(key)}
                    onCheckedChange={() => toggleRestoreTable(key)}
                    className="border-magy-teal-primary! data-[state=checked]:bg-magy-teal-primary! data-[state=checked]:text-magy-dark-bg! shrink-0"
                  />
                  <span className="truncate">{t(labelKey)}</span>
                </span>
                <span className="text-sm text-magy-violet-text text-right tabular-nums">
                  {compare?.local.counts[key] ?? '…'}
                </span>
                <span className="text-sm font-bold text-magy-lime-text text-right tabular-nums">
                  {confirmSnapshot?.counts?.[key] ?? 0}
                </span>
              </label>
            ))}
          </div>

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
              disabled={pullingId === confirmSnapshot?.id || restoreTables.length === 0}
              onClick={() => void handlePull()}
              className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold"
            >
              {pullingId === confirmSnapshot?.id ? BUSY_LABEL : t('settings.sync.restoreButton')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

// #endregion
