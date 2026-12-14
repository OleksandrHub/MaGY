import { useState } from 'react';
import { CloudIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { DriveSyncControls } from '@/components/DriveSyncControls';
import { FLOATING_SYNC_BUTTON_POSITION } from '@/components/layout/types';
import { isSyncPaused, needsAttention } from '@/sync/status';
import { DriveSyncStatus } from '@/sync/types';
import { useDriveSync } from '@/sync/useDriveSync';
import { useDriveSyncTriggers } from '@/sync/useDriveSyncTriggers';

const DOT_TONE: Partial<Record<DriveSyncStatus, string>> = {
  [DriveSyncStatus.NeedsLogin]: 'bg-magy-teal-primary',
  [DriveSyncStatus.Offline]: 'bg-magy-lime-primary',
  [DriveSyncStatus.Error]: 'bg-magy-warning',
};

const reloadPage = () => window.location.reload();

export const DriveSyncBanner: React.FC = () => {
  useDriveSyncTriggers();
  const t = useT();
  const { status, errorCode, pending, lastSyncedAt, reloadSuggested, connect, syncNow } = useDriveSync();
  const [open, setOpen] = useState(false);

  const label = t('settings.sync.title');
  const dotTone = DOT_TONE[status] ?? 'bg-magy-teal-primary';

  const handleConnect = () => {
    setOpen(false);
    connect();
  };

  const handleSyncNow = () => {
    setOpen(false);
    syncNow();
  };

  if (!needsAttention(status, pending, reloadSuggested)) return null;

  if (isSyncPaused(status, errorCode, lastSyncedAt) && !reloadSuggested) {
    return (
      <Button
        variant="ghost"
        onClick={connect}
        className={`fixed z-40 ${FLOATING_SYNC_BUTTON_POSITION} h-10 rounded-full bg-magy-surface! border border-magy-border text-magy-muted! hover:text-magy-text! shadow-md px-4 gap-2 text-xs`}
      >
        <CloudIcon className="size-4" />
        {t('sync.drive.syncNow')}
      </Button>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          aria-label={label}
          title={label}
          className={`fixed z-40 ${FLOATING_SYNC_BUTTON_POSITION} size-10 rounded-full bg-magy-surface! border border-magy-border text-magy-muted! hover:text-magy-text! shadow-md p-0`}
        >
          <CloudIcon className="size-4" />
          <span className={`absolute top-1 right-1 size-2.5 rounded-full ${dotTone}`} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        className="bg-magy-surface border border-magy-border text-magy-text font-body flex flex-col gap-3"
      >
        {reloadSuggested && (
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs">{t('sync.drive.reloadText')}</p>
            <Button size="sm" variant="ghost" onClick={reloadPage} className="text-magy-teal-text shrink-0">
              {t('sync.drive.reload')}
            </Button>
          </div>
        )}
        {status !== DriveSyncStatus.Idle && (
          <DriveSyncControls
            status={status}
            errorCode={errorCode}
            pending={pending}
            lastSyncedAt={lastSyncedAt}
            onConnect={handleConnect}
            onSyncNow={handleSyncNow}
          />
        )}
      </PopoverContent>
    </Popover>
  );
};
