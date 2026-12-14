import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Task } from '../types';
import { EditContent } from './edit/EditContent';
import { EditProperties } from './edit/EditProperties';
import { useEditTaskForm } from './edit/useEditTaskForm';

interface EditTaskModalProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EditTaskModal: React.FC<EditTaskModalProps> = ({ task, open, onOpenChange }) => {
  const t = useT();
  const { draft, update, save } = useEditTaskForm(task, () => onOpenChange(false));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col gap-0 overflow-hidden p-0 bg-magy-surface border border-magy-border text-magy-text font-body max-h-[90dvh] sm:max-w-5xl max-sm:inset-0 max-sm:top-0 max-sm:left-0 max-sm:translate-x-0 max-sm:translate-y-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-none max-sm:ring-0">
        <DialogHeader className="border-b border-magy-border px-5 py-3">
          <DialogTitle className="text-sm font-bold uppercase text-magy-muted">{t('edit.title')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden lg:flex lg:flex-col">
            <div className="lg:grid lg:flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[minmax(0,1fr)]">
              <EditContent task={task} draft={draft} update={update} />
              <EditProperties task={task} draft={draft} update={update} />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-magy-border px-5 py-3 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="text-magy-muted">
              {t('edit.cancel')}
            </Button>
            <Button type="submit" disabled={!draft.title.trim()} className="bg-magy-lime-primary! text-magy-dark-bg! font-bold px-8">
              {t('edit.save')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
