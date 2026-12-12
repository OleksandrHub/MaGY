import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface ClearWeekDialogProps {
  count: number;
  onConfirm: () => void;
  onClose: () => void;
}

export const ClearWeekDialog: React.FC<ClearWeekDialogProps> = ({ count, onConfirm, onClose }) => {
  const t = useT();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-lime-text">{t('slot.clearWeekTitle')}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-magy-muted">{t('slot.clearWeekText', { n: count })}</p>
        <DialogFooter className="mt-2 gap-2">
          <Button variant="ghost" onClick={onClose} className="text-magy-muted">
            {t('slot.cancel')}
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            {t('slot.clearWeekConfirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
