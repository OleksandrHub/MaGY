import { useState, useSyncExternalStore } from 'react';
import { CloudIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useSyncStore, getSyncReminder } from '@/store/useSyncStore';
import { SyncReminder } from '@/store/types/sync';
import { getSyncMarkers, subscribeSyncMarkers } from '@/lib/syncMarkers';
import { db } from '@/lib/db';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { BUSY_LABEL } from '@/utils/ui';
import { FLOATING_SYNC_BUTTON_POSITION } from '@/components/layout/types';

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
  const { available, ready, snapshots, pushing, pulling, push, pull } = useSyncStore();
  const markers = useSyncExternalStore(subscribeSyncMarkers, () => getSyncMarkers(db.name));
  const [dismissedKey, setDismissedKey] = useState('');
  const [open, setOpen] = useState(false);

  const busy = pushing || pulling;
  const reminder = getSyncReminder(markers, snapshots);
  const latest = snapshots[0];
  const key = `${reminder}:${markers.syncedAt}:${latest?.id ?? ''}`;

  if (!authUser || !ready || !available || !isOnline || busy) return null;
  if (reminder === SyncReminder.None || dismissedKey === key) return null;

  const device = latest?.deviceName ?? '';

  const handlePull = () => {
    if (!latest) return;
    if (reminder === SyncReminder.Diverged && !confirm(t('sync.pullConfirm'))) return;
    setOpen(false);
    void pull(latest.id);
  };

  const handlePush = () => {
    setOpen(false);
    void push();
  };

  const message =
    reminder === SyncReminder.Unsent
      ? t('sync.banner.unsent')
      : reminder === SyncReminder.Outdated
        ? t('sync.banner.outdated', { device })
        : t('sync.banner.diverged', { device });

  const canPull = reminder !== SyncReminder.Unsent;
  const canPush = reminder !== SyncReminder.Outdated;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          aria-label={message}
          title={message}
          className={`fixed z-40 ${FLOATING_SYNC_BUTTON_POSITION} size-10 rounded-full bg-magy-surface! border border-magy-border text-magy-muted! hover:text-magy-text! shadow-md p-0`}
        >
          <CloudIcon className="size-4" />
          <span className={`absolute top-1 right-1 size-2.5 rounded-full ${TONE[reminder]}`} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        className="bg-magy-surface border border-magy-border text-magy-text font-body flex flex-col gap-3"
      >
        <p className="text-xs">{message}</p>
        <div className="flex flex-wrap gap-1.5 justify-end">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setOpen(false);
              setDismissedKey(key);
            }}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('sync.banner.later')}
          </Button>
          {canPull && (
            <Button
              size="sm"
              disabled={busy}
              onClick={handlePull}
              className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold"
            >
              {busy ? BUSY_LABEL : t('sync.banner.pull')}
            </Button>
          )}
          {canPush && (
            <Button
              size="sm"
              disabled={busy}
              onClick={handlePush}
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
            >
              {busy ? BUSY_LABEL : t('sync.banner.push')}
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

// #endregion
