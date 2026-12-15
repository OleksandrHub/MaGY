import { LockIcon } from 'lucide-react';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { useDragReorder } from '@/hooks/useDragReorder';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { Task } from '../../types';
import { MoveButtons } from '../MoveButtons';

export const SubtaskTiles: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const toggleSubtask = useTaskStore((state) => state.toggleSubtask);
  const moveSubtask = useTaskStore((state) => state.moveSubtask);
  const moveSubtaskToIndex = useTaskStore((state) => state.moveSubtaskToIndex);
  const { draggedId, dropTargetId, getItemProps } = useDragReorder({
    onMove: (sourceId, targetId) =>
      moveSubtaskToIndex(task.id, sourceId, task.subtasks.findIndex((subtask) => subtask.id === targetId)),
  });

  return (
    <div className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
      {task.subtasks.map((subtask, index) => {
        const isLocked = !subtask.isCompleted && task.subtasks.slice(0, index).some((item) => !item.isCompleted);
        return (
          <label
            key={subtask.id}
            {...getItemProps(subtask.id)}
            className={cn(
              'flex items-center gap-3 min-h-11 px-3 py-2 rounded-lg border border-magy-border text-sm cursor-pointer',
              isLocked && 'cursor-grab text-magy-muted',
              draggedId === subtask.id && 'opacity-40',
              dropTargetId === subtask.id && 'border-magy-lime-primary'
            )}
          >
            <Checkbox
              checked={subtask.isCompleted}
              disabled={isLocked}
              onCheckedChange={() => toggleSubtask(task.id, subtask.id)}
            />
            <span className={cn('flex-1 min-w-0 break-words', subtask.isCompleted && 'line-through text-magy-muted')}>
              {subtask.title}
            </span>
            {isLocked && <LockIcon className="size-3.5 shrink-0" aria-label={t('task.locked')} />}
            <MoveButtons
              title={subtask.title}
              isFirst={index === 0}
              isLast={index === task.subtasks.length - 1}
              onMoveUp={() => moveSubtask(task.id, subtask.id, 'up')}
              onMoveDown={() => moveSubtask(task.id, subtask.id, 'down')}
            />
          </label>
        );
      })}
    </div>
  );
};
