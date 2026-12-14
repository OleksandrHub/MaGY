import { useState } from 'react';
import { UserPlusIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { FLOATING_SYNC_BUTTON_POSITION, GUEST_REMINDER_INTERVAL_MS } from '@/components/layout/types';
import { usePersistedState } from '@/hooks/usePersistedState';
import { useAuthStore } from '@/store/useAuthStore';

const isTimestamp = (value: unknown) => typeof value === 'number';

export const GuestReminder: React.FC = () => {
  const t = useT();
  const setGuest = useAuthStore((state) => state.setGuest);
  const [remindedAt, setRemindedAt] = usePersistedState<number>('guest.remindedAt', 0, isTimestamp);
  const [open, setOpen] = useState(() => Date.now() - remindedAt > GUEST_REMINDER_INTERVAL_MS);
  const label = t('settings.guest.title');

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setRemindedAt(Date.now());
  };

  const handleSignIn = () => {
    setRemindedAt(Date.now());
    setGuest(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          aria-label={label}
          title={label}
          className={`fixed z-40 ${FLOATING_SYNC_BUTTON_POSITION} size-10 rounded-full bg-magy-surface! border border-magy-border text-magy-muted! hover:text-magy-text! shadow-md p-0`}
        >
          <UserPlusIcon className="size-4" />
          <span className="absolute top-1 right-1 size-2.5 rounded-full bg-magy-teal-primary" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        className="bg-magy-surface border border-magy-border text-magy-text font-body flex flex-col gap-3"
      >
        <p className="text-sm font-heading">{label}</p>
        <p className="text-xs text-magy-muted">{t('settings.guest.text')}</p>
        <Button size="sm" onClick={handleSignIn}>
          {t('settings.guest.signIn')}
        </Button>
      </PopoverContent>
    </Popover>
  );
};
