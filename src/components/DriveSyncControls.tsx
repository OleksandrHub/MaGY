import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { formatDateTime24 } from '@/lib/formatDateTime';
import { Button } from '@/components/ui/button';
import { isSyncPaused, statusMessageKey } from '@/sync/status';
import { DriveSyncStatus, type DriveSyncErrorCode } from '@/sync/types';
import { BUSY_LABEL } from '@/utils/ui';

interface DriveSyncControlsProps {
  status: DriveSyncStatus;
  errorCode: DriveSyncErrorCode | null;
  pending: boolean;
  lastSyncedAt: string | null;
  onConnect: () => void;
  onSyncNow: () => void;
}

const ERROR_TONE_STATUSES: DriveSyncStatus[] = [DriveSyncStatus.Error, DriveSyncStatus.NeedsLogin];

export const DriveSyncControls: React.FC<DriveSyncControlsProps> = ({
  status,
  errorCode,
  pending,
  lastSyncedAt,
  onConnect,
  onSyncNow,
}) => {
  const t = useT();
  const language = useI18nStore((state) => state.language);

  const syncing = status === DriveSyncStatus.Syncing;
  const needsLogin = status === DriveSyncStatus.NeedsLogin;
  const paused = isSyncPaused(status, errorCode, lastSyncedAt);
  const time = lastSyncedAt ? formatDateTime24(new Date(lastSyncedAt), language) : '';
  const message = t(statusMessageKey(status, errorCode, pending, lastSyncedAt), { time });
  const tone = ERROR_TONE_STATUSES.includes(status) && !paused ? 'text-magy-error-text' : 'text-magy-muted';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className={`text-xs ${tone} min-w-0`}>{message}</p>
      <Button
        onClick={needsLogin ? onConnect : onSyncNow}
        disabled={syncing}
        className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold shrink-0"
      >
        {syncing ? BUSY_LABEL : t(needsLogin && !paused ? 'sync.drive.connect' : 'sync.drive.syncNow')}
      </Button>
    </div>
  );
};
