import React from 'react';
import { useSyncStore, sumCounts } from '@/store/useSyncStore';
import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { formatDateTime24 } from '@/lib/formatDateTime';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

/**
 * Shown once, right after a first login on a device that has no local data
 * yet (see wasNewEmptyDatabase in lib/db.ts), when the account already has a
 * cloud snapshot from another device. Lets the user pull it in immediately
 * instead of discovering it later in Settings.
 */
export const NewDeviceSyncDialog: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const { snapshots, pulling, pull } = useSyncStore();
  const latest = open ? (snapshots[0] ?? null) : null;

  if (!latest) return null;

  const handleRestore = async () => {
    const id = latest.id;
    onClose();
    await pull(id);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-teal-text">
            {t('sync.newDeviceTitle')}
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-magy-muted">
          {t('sync.newDeviceText', {
            device: latest.deviceName,
            count: sumCounts(latest.counts),
          })}
        </p>
        <p className="text-xs text-magy-muted">
          {latest.pushedAt ? formatDateTime24(new Date(latest.pushedAt), language) : ''}
        </p>

        <DialogFooter className="mt-2">
          <Button type="button" variant="ghost" onClick={onClose} className="text-magy-muted hover:text-magy-text">
            {t('sync.newDeviceSkip')}
          </Button>
          <Button
            type="button"
            disabled={pulling}
            onClick={() => void handleRestore()}
            className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold"
          >
            {pulling ? '…' : t('sync.newDeviceRestore')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
