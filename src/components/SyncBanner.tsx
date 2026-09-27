import { useState, useSyncExternalStore } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useSyncStore, getSyncReminder } from '@/store/useSyncStore';
import { SyncReminder } from '@/store/types/sync';
import { getSyncMarkers, subscribeSyncMarkers } from '@/lib/syncMarkers';
import { db } from '@/lib/db';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { Button } from '@/components/ui/button';
import { BUSY_LABEL } from '@/utils/ui';

// #region Constants

const TONE: Record<Exclude<SyncReminder, typeof SyncReminder.None>, string> = {
  [SyncReminder.Unsent]: 'bg-magy-teal-primary',
  [SyncReminder.Outdated]: 'bg-magy-lime-primary',
  [SyncReminder.Diverged]: 'bg-magy-warning',
};

// #endregion

// #region Component

// Sync reminder — see docs/dev/sync-reminder.md.
export const SyncBanner: React.FC = () => {
  const t = useT();
  const isOnline = useOnlineStatus();
  const authUser = useAuthStore((state) => state.user);
  const { available, ready, snapshots, pushing, pulling, merging, push, pull, merge } = useSyncStore();
  const markers = useSyncExternalStore(subscribeSyncMarkers, () => getSyncMarkers(db.name));
  const [dismissedKey, setDismissedKey] = useState('');

  const busy = pushing || pulling || merging;
  const reminder = getSyncReminder(markers, snapshots);
  const latest = snapshots[0];
  const key = `${reminder}:${markers.syncedAt}:${latest?.id ?? ''}`;

  if (!authUser || !ready || !available || !isOnline || busy) return null;
  if (reminder === SyncReminder.None || dismissedKey === key) return null;

  const device = latest?.deviceName ?? '';

  const handleAction = () => {
    if (reminder === SyncReminder.Unsent) {
      void push();
    } else if (reminder === SyncReminder.Outdated && latest) {
      void pull(latest.id);
    } else if (latest && confirm(t('sync.mergeConfirm'))) {
      void merge(latest.id);
    }
  };

  const message =
    reminder === SyncReminder.Unsent
      ? t('sync.banner.unsent')
      : reminder === SyncReminder.Outdated
        ? t('sync.banner.outdated', { device })
        : t('sync.banner.diverged', { device });

  const actionLabel =
    reminder === SyncReminder.Unsent
      ? t('sync.banner.push')
      : reminder === SyncReminder.Outdated
        ? t('sync.banner.pull')
        : t('sync.banner.merge');

  return (
    <div
      role="status"
      className={`sticky top-0 z-40 w-full shrink-0 min-h-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-1.5 text-magy-dark-bg text-xs font-bold text-center shadow-md ${TONE[reminder]}`}
    >
      <span className="min-w-0">{message}</span>
      <div className="flex gap-1.5 shrink-0">
        <Button
          size="sm"
          disabled={busy}
          onClick={handleAction}
          className="bg-magy-dark-bg! text-white! hover:bg-magy-dark-bg/85! font-bold"
        >
          {busy ? BUSY_LABEL : actionLabel}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setDismissedKey(key)}
          className="text-magy-dark-bg! hover:bg-magy-dark-bg/10!"
        >
          {t('sync.banner.later')}
        </Button>
      </div>
    </div>
  );
};

// #endregion
