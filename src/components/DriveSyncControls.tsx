import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { formatDateTime24 } from '@/lib/formatDateTime';
import { Button } from '@/components/ui/button';
import { statusMessageKey } from '@/sync/status';
import { DriveSyncStatus, SyncMode, type DriveLastResult, type DriveSyncErrorCode } from '@/sync/types';
import { BUSY_LABEL } from '@/utils/ui';

interface DriveSyncControlsProps {
  status: DriveSyncStatus;
  errorCode: DriveSyncErrorCode | null;
  pending: boolean;
  lastSyncedAt: string | null;
  lastResult?: DriveLastResult | null;
  onConnect: () => void;
  onPull: () => void;
  onPush: () => void;
}

const ERROR_TONE_STATUSES: DriveSyncStatus[] = [DriveSyncStatus.Error, DriveSyncStatus.NeedsLogin];

const BUTTON_CLASS = 'font-bold shrink-0';

const PRIMARY_CLASS = `${BUTTON_CLASS} bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary!`;

export const DriveSyncControls: React.FC<DriveSyncControlsProps> = ({
  status,
  errorCode,
  pending,
  lastSyncedAt,
  lastResult = null,
  onConnect,
  onPull,
  onPush,
}) => {
  const t = useT();
  const language = useI18nStore((state) => state.language);

  const syncing = status === DriveSyncStatus.Syncing;
  const needsLogin = status === DriveSyncStatus.NeedsLogin;
  const time = lastSyncedAt ? formatDateTime24(new Date(lastSyncedAt), language) : '';
  const message = t(statusMessageKey(status, errorCode, pending, lastSyncedAt), { time });
  const tone = ERROR_TONE_STATUSES.includes(status) ? 'text-magy-error-text' : 'text-magy-muted';

  const sections = lastResult
    ? [
        ...Object.entries(lastResult.counts).map(([table, count]) => `${t(`sync.count.${table}`)}: ${count}`),
        ...(lastResult.settings > 0 ? [`${t('sync.drive.settings')}: ${lastResult.settings}`] : []),
      ]
    : [];
  const lastResultMessage = lastResult
    ? t(lastResult.mode === SyncMode.Push ? 'sync.drive.lastPushed' : 'sync.drive.lastPulled', {
        time: formatDateTime24(new Date(lastResult.at), language),
        sections: sections.join(', '),
      })
    : '';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className={`text-xs ${tone} min-w-0`}>{message}</p>
      <div className="flex flex-wrap gap-2">
        {needsLogin ? (
          <Button onClick={onConnect} className={PRIMARY_CLASS}>
            {t('sync.drive.connect')}
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onPull} disabled={syncing} className={`${BUTTON_CLASS} text-magy-teal-text`}>
              {syncing ? BUSY_LABEL : t('sync.drive.pull')}
            </Button>
            <Button onClick={onPush} disabled={syncing} className={PRIMARY_CLASS}>
              {syncing ? BUSY_LABEL : t('sync.drive.push')}
            </Button>
          </>
        )}
      </div>
      {lastResultMessage && <p className="text-xs text-magy-muted w-full">{lastResultMessage}</p>}
    </div>
  );
};
