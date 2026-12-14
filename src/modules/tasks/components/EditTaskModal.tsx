import { useT } from '@/i18n/useI18nStore';
import { Dialog } from '@/components/ui/dialog';
import type { Task } from '../types';
import { EditContent } from './edit/EditContent';
import { EditProperties } from './edit/EditProperties';
import { TaskFormDialog } from './edit/TaskFormDialog';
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
      <TaskFormDialog
        heading={t('edit.title')}
        submitLabel={t('edit.save')}
        isSubmitDisabled={!draft.title.trim()}
        onSubmit={save}
        onCancel={() => onOpenChange(false)}
      >
        <EditContent task={task} draft={draft} update={update} />
        <EditProperties task={task} draft={draft} update={update} />
      </TaskFormDialog>
    </Dialog>
  );
};
