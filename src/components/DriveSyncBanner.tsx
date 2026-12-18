import { useState } from 'react';
import {
  CloudAlertIcon,
  CloudCheckIcon,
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
import { DriveSyncStatus } from '@/sync/types';
import { useDriveSync } from '@/sync/useDriveSync';
import { useDriveSyncWatch } from '@/sync/useDriveSyncWatch';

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

const BUTTON_CLASS = `fixed z-40 ${FLOATING_SYNC_BUTTON_POSITION} h-10 rounded-full bg-magy-surface! border border-magy-border text-magy-muted! hover:text-magy-text! shadow-md px-4 gap-2 text-xs`;

export const DriveSyncBanner: React.FC = () => {
  useDriveSyncWatch();
  const t = useT();
  const { status, errorCode, pending, lastSyncedAt, lastResult, connect, pull, push } = useDriveSync();
  const [open, setOpen] = useState(false);

  if (status === DriveSyncStatus.Disabled) return null;

  const title = t('settings.sync.title');
  const look = status === DriveSyncStatus.Idle && pending ? PENDING_LOOK : BUTTON_LOOKS[status];

  const handleConnect = () => {
    setOpen(false);
    connect();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" title={title} className={BUTTON_CLASS}>
          <look.icon className={status === DriveSyncStatus.Syncing ? 'size-4 animate-spin' : 'size-4'} />
          {t(look.labelKey)}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        className="bg-magy-surface border border-magy-border text-magy-text font-body flex flex-col gap-3"
      >
        <p className="text-sm font-bold">{title}</p>
        <p className="text-xs text-magy-muted">{t('sync.drive.howItWorks')}</p>
        <DriveSyncControls
          status={status}
          errorCode={errorCode}
          pending={pending}
          lastSyncedAt={lastSyncedAt}
          lastResult={lastResult}
          onConnect={handleConnect}
          onPull={pull}
          onPush={push}
        />
      </PopoverContent>
    </Popover>
  );
};
