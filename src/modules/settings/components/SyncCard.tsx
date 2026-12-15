import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DriveSyncControls } from '@/components/DriveSyncControls';
import { useAuthStore } from '@/store/useAuthStore';
import { isDriveSyncConfigured } from '@/sync/googleAuth';
import { DriveSyncStatus } from '@/sync/types';
import { useDriveSync } from '@/sync/useDriveSync';
import { CARD_CLASS } from '../types';
import { DriveBackups } from './DriveBackups';

export const SyncCard: React.FC = () => {
  const t = useT();
  const drive = useDriveSync();
  const user = useAuthStore((state) => state.user);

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
          onConnect={drive.connect}
          onPull={drive.pull}
          onPush={drive.push}
        />
        {drive.status !== DriveSyncStatus.NeedsLogin && <DriveBackups key={user.uid} />}
      </CardContent>
    </Card>
  );
};
