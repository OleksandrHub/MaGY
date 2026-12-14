import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface TaskFormDialogProps {
  heading: string;
  submitLabel: string;
  isSubmitDisabled?: boolean;
  notice?: React.ReactNode;
  onSubmit: (event: React.FormEvent) => void;
  onCancel: () => void;
  children: React.ReactNode;
}

const CONTENT_CLASS =
  'flex flex-col gap-0 overflow-hidden p-0 bg-magy-surface border border-magy-border text-magy-text font-body max-h-[92dvh] lg:h-[92dvh] sm:max-w-[min(100rem,96vw)] max-sm:inset-0 max-sm:top-0 max-sm:left-0 max-sm:translate-x-0 max-sm:translate-y-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-none max-sm:ring-0';

export const TaskFormDialog: React.FC<TaskFormDialogProps> = ({
  heading,
  submitLabel,
  isSubmitDisabled,
  notice,
  onSubmit,
  onCancel,
  children,
}) => {
  const t = useT();

  return (
    <DialogContent className={CONTENT_CLASS}>
      <DialogHeader className="border-b border-magy-border px-5 py-3">
        <DialogTitle className="text-sm font-bold uppercase text-magy-muted">{heading}</DialogTitle>
      </DialogHeader>
      <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0">
        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
          {children}
        </div>
        {notice}
        <div className="flex justify-end gap-2 border-t border-magy-border px-5 py-3 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button type="button" variant="ghost" onClick={onCancel} className="text-magy-muted">
            {t('edit.cancel')}
          </Button>
          <Button
            type="submit"
            disabled={isSubmitDisabled}
            className="bg-magy-lime-primary! text-magy-dark-bg! font-bold px-8"
          >
            {submitLabel}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
};
