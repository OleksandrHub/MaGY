import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DriveSyncControls } from '@/components/DriveSyncControls';
import { Switch } from '@/components/ui/switch';
import { useAuthStore } from '@/store/useAuthStore';
import { isDriveSyncConfigured } from '@/sync/googleAuth';
import { DriveSyncStatus } from '@/sync/types';
import { useDriveSync } from '@/sync/useDriveSync';
import { useDriveSyncStore } from '@/sync/useDriveSyncStore';
import { CARD_CLASS } from '../types';
import { DriveBackups } from './DriveBackups';

export const SyncCard: React.FC = () => {
  const t = useT();
  const drive = useDriveSync();
  const user = useAuthStore((state) => state.user);
  const autoSync = useDriveSyncStore((state) => state.autoSync);
  const setAutoSync = useDriveSyncStore((state) => state.setAutoSync);

  if (!user || !isDriveSyncConfigured()) return null;

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text">{t('settings.sync.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-xs text-magy-muted">{t('settings.sync.driveDescription')}</p>
        <DriveSyncControls
          status={drive.status}
          errorCode={drive.errorCode}
          pending={drive.pending}
          lastSyncedAt={drive.lastSyncedAt}
          lastResult={drive.lastResult}
          onConnect={drive.connect}
          onPull={drive.pull}
          onPush={drive.push}
        />
        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="text-sm text-magy-text block">{t('sync.drive.auto')}</span>
            <span className="text-xs text-magy-muted">{t('sync.drive.autoHint')}</span>
          </div>
          <Switch checked={autoSync} onCheckedChange={setAutoSync} />
        </div>
        {drive.status !== DriveSyncStatus.NeedsLogin && <DriveBackups key={user.uid} />}
      </CardContent>
    </Card>
  );
};
