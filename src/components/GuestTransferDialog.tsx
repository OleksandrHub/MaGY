import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { isGuestTransferDecided, markGuestTransferDecided } from '@/lib/db';
import { countGuestData, transferGuestData } from '@/lib/guestData';
import { refreshStores } from '@/sync/refreshStores';

interface GuestTransferDialogProps {
  uid: string;
}

export const GuestTransferDialog: React.FC<GuestTransferDialogProps> = ({ uid }) => {
  const t = useT();
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isGuestTransferDecided(uid)) return;
    let isCancelled = false;
    void countGuestData().then((total) => {
      if (isCancelled || total === 0) return;
      setCount(total);
      setOpen(true);
    });
    return () => {
      isCancelled = true;
    };
  }, [uid]);

  const handleSkip = () => {
    markGuestTransferDecided(uid);
    setOpen(false);
  };

  const handleTransfer = async () => {
    setBusy(true);
    try {
      await refreshStores(await transferGuestData(uid));
      markGuestTransferDecided(uid);
      setOpen(false);
      toast.success(t('guestTransfer.done'));
    } catch {
      toast.error(t('guestTransfer.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-text">{t('guestTransfer.title')}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-magy-muted -mt-2">{t('guestTransfer.text', { n: count })}</p>
        <DialogFooter className="mt-2">
          <Button variant="ghost" disabled={busy} onClick={handleSkip} className="text-magy-muted hover:text-magy-text">
            {t('guestTransfer.skip')}
          </Button>
          <Button disabled={busy} onClick={() => void handleTransfer()}>
            {t('guestTransfer.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
