import { useState } from 'react';
import {
  CloudAlertIcon,
  CloudCheckIcon,
  CloudIcon,
  CloudOffIcon,
  CloudUploadIcon,
  RefreshCwIcon,
  type LucideIcon,
} from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { DriveSyncControls } from '@/components/DriveSyncControls';
import { FLOATING_SYNC_BUTTON_POSITION } from '@/components/layout/types';
import { isSyncPaused } from '@/sync/status';
import { DriveSyncStatus } from '@/sync/types';
import { useDriveSync } from '@/sync/useDriveSync';
import { useDriveSyncTriggers } from '@/sync/useDriveSyncTriggers';

interface SyncButtonLook {
  icon: LucideIcon;
  labelKey: string;
}

const BUTTON_LOOKS: Record<Exclude<DriveSyncStatus, typeof DriveSyncStatus.Disabled>, SyncButtonLook> = {
  [DriveSyncStatus.Idle]: { icon: CloudCheckIcon, labelKey: 'sync.drive.button.synced' },
  [DriveSyncStatus.Syncing]: { icon: RefreshCwIcon, labelKey: 'sync.drive.status.syncing' },
  [DriveSyncStatus.NeedsLogin]: { icon: CloudAlertIcon, labelKey: 'sync.drive.button.signIn' },
  [DriveSyncStatus.Offline]: { icon: CloudOffIcon, labelKey: 'sync.drive.button.offline' },
  [DriveSyncStatus.Error]: { icon: CloudAlertIcon, labelKey: 'sync.drive.button.error' },
};

const PENDING_LOOK: SyncButtonLook = { icon: CloudUploadIcon, labelKey: 'sync.drive.button.pending' };

const PAUSED_LOOK: SyncButtonLook = { icon: CloudIcon, labelKey: 'sync.drive.syncNow' };

const BUTTON_CLASS = `fixed z-40 ${FLOATING_SYNC_BUTTON_POSITION} h-10 rounded-full bg-magy-surface! border border-magy-border text-magy-muted! hover:text-magy-text! shadow-md px-4 gap-2 text-xs`;

export const DriveSyncBanner: React.FC = () => {
  useDriveSyncTriggers();
  const t = useT();
  const { status, errorCode, pending, lastSyncedAt, connect, syncNow } = useDriveSync();
  const [open, setOpen] = useState(false);

  const label = t('settings.sync.title');

  const handleConnect = () => {
    setOpen(false);
    connect();
  };

  const handleSyncNow = () => syncNow();

  if (status === DriveSyncStatus.Disabled) return null;

  const paused = isSyncPaused(status, errorCode, lastSyncedAt);
  const waiting = status === DriveSyncStatus.Idle && pending;
  const look = paused ? PAUSED_LOOK : waiting ? PENDING_LOOK : BUTTON_LOOKS[status];
  const content = (
    <>
      <look.icon className={status === DriveSyncStatus.Syncing ? 'size-4 animate-spin' : 'size-4'} />
      {t(look.labelKey)}
    </>
  );

  if (paused) {
    return (
      <Button variant="ghost" onClick={connect} className={BUTTON_CLASS}>
        {content}
      </Button>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" title={label} className={BUTTON_CLASS}>
          {content}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        className="bg-magy-surface border border-magy-border text-magy-text font-body flex flex-col gap-3"
      >
        <p className="text-sm font-bold">{label}</p>
        <p className="text-xs text-magy-muted">{t('sync.drive.howItWorks')}</p>
        <DriveSyncControls
          status={status}
          errorCode={errorCode}
          pending={pending}
          lastSyncedAt={lastSyncedAt}
          onConnect={handleConnect}
          onSyncNow={handleSyncNow}
        />
      </PopoverContent>
    </Popover>
  );
};
