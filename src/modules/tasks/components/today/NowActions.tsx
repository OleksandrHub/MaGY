import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { useTaskDialogStore } from '../../store/useTaskDialogStore';
import type { Task } from '../../types';

export const NowActions: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const toggleTask = useTaskStore((state) => state.toggleTask);
  const setTaskStatus = useTaskStore((state) => state.setTaskStatus);
  const skipTask = useTaskStore((state) => state.skipTask);
  const openDialog = useTaskDialogStore((state) => state.open);

  const handleDone = () => {
    if (task.type === 'ONE_TIME') setTaskStatus(task.id, 'COMPLETED');
    else if (task.type === 'EVENT_TRIGGERED') openDialog('eventComplete', task);
    else toggleTask(task.id);
  };

  return (
    <div className="flex gap-2">
      {task.type === 'HABIT' && (
        <Button variant="outline" size="lg" onClick={() => skipTask(task.id)} className="border-magy-border">
          {t('tasks.today.skip')}
        </Button>
      )}
      <Button size="lg" onClick={handleDone} className="bg-magy-lime-primary! text-magy-dark-bg! font-bold px-8">
        {t('tasks.today.done')}
      </Button>
    </div>
  );
};
