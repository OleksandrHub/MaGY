import { useT } from '@/i18n/useI18nStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { DeleteWalletDialogProps } from '../types';

// #region Component

export const DeleteWalletDialog: React.FC<DeleteWalletDialogProps> = ({
  wallet,
  transactionCount,
  onConfirm,
  onCancel,
}) => {
  const t = useT();

  return (
    <Dialog open={wallet !== undefined} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-error-text">
            {t('finance.wallet.deleteTitle')}
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-magy-muted">
          {t('finance.wallet.deleteConfirm', { name: wallet?.name ?? '' })}
        </p>
        {transactionCount > 0 && (
          <p className="text-xs text-magy-warning-text bg-magy-warning/10 border border-magy-warning/30 rounded-md px-3 py-2">
            {t('finance.wallet.deleteTransactions', { count: transactionCount })}
          </p>
        )}
        <DialogFooter className="mt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('delete.cancel')}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            className="bg-magy-error! text-magy-dark-bg! font-bold"
          >
            {t('finance.wallet.deleteAction')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
