import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { FormError } from '@/components/ui/form-error';
import { CreateProperties } from './edit/CreateProperties';
import { EditSubtasks } from './edit/EditSubtasks';
import { OverloadNotice } from './edit/OverloadNotice';
import { TaskFormDialog } from './edit/TaskFormDialog';
import { TitleField } from './edit/TitleField';
import { useCreateTaskForm } from './edit/useCreateTaskForm';

interface CreateTaskModalProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  initialDueDate?: string;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  open: controlledOpen,
  onOpenChange,
  initialDueDate,
}) => {
  const t = useT();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const { draft, update, submit, isTitleMissing, overload } = useCreateTaskForm(open, initialDueDate, () =>
    setOpen(false)
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlledOpen === undefined && (
        <DialogTrigger
          render={
            <Button className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold">
              {t('tasks.create')}
            </Button>
          }
        />
      )}
      <TaskFormDialog
        heading={t('create.title')}
        submitLabel={t('create.submit')}
        notice={
          overload.isShown && (
            <OverloadNotice
              conflicts={overload.conflicts}
              addAnyway={overload.addAnyway}
              moveToTomorrow={overload.moveToTomorrow}
              dismiss={overload.dismiss}
            />
          )
        }
        onSubmit={submit}
        onCancel={() => setOpen(false)}
      >
        <div className="flex flex-col gap-5 min-w-0 p-5 lg:overflow-y-auto">
          <div>
            <TitleField value={draft.title} onChange={(title) => update({ title })} isInvalid={isTitleMissing} />
            <FormError message={isTitleMissing ? t('create.titleRequired') : undefined} />
          </div>
          <EditSubtasks subtasks={draft.subtasks} onChange={(subtasks) => update({ subtasks })} />
        </div>
        <CreateProperties draft={draft} update={update} />
      </TaskFormDialog>
    </Dialog>
  );
};
