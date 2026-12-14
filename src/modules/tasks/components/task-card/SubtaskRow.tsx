import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon, LockIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import type { DragReorderItemProps } from '@/hooks/types';
import { cn } from '@/lib/utils';
import type { Task } from '../../types';

interface SubtaskRowProps {
  subtask: Task['subtasks'][number];
  isLocked: boolean;
  isFirst: boolean;
  isLast: boolean;
  isDragged: boolean;
  isDropTarget: boolean;
  itemProps: DragReorderItemProps;
  onToggle: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

const REVEAL_ON_HOVER =
  '[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/row:opacity-100 group-focus-within/row:opacity-100';

export const SubtaskRow: React.FC<SubtaskRowProps> = ({
  subtask,
  isLocked,
  isFirst,
  isLast,
  isDragged,
  isDropTarget,
  itemProps,
  onToggle,
  onMoveUp,
  onMoveDown,
}) => {
  const t = useT();
  const textClass = subtask.isCompleted
    ? 'line-through text-magy-muted'
    : isLocked
      ? 'text-magy-muted cursor-not-allowed'
      : 'text-magy-text';

  return (
    <div
      {...itemProps}
      className={cn(
        'group/row flex items-center gap-2 rounded-md hover:bg-magy-surface-hover/40 px-1 -mx-1 cursor-grab active:cursor-grabbing transition-colors duration-200',
        isDragged && 'opacity-40',
        isDropTarget && 'ring-1 ring-magy-lime-primary'
      )}
    >
      <GripVerticalIcon className={cn('size-4 shrink-0 text-magy-muted', REVEAL_ON_HOVER)} />
      <Checkbox
        checked={subtask.isCompleted}
        disabled={isLocked}
        onCheckedChange={onToggle}
        className="border-magy-teal-primary! data-[state=checked]:bg-magy-teal-primary!"
      />
      <span className={cn('text-sm font-body flex-1 min-w-0 break-words', textClass)}>
        {t('task.step', { n: subtask.order })}: {subtask.title}
      </span>
      {isLocked && <LockIcon className="size-3.5 shrink-0 text-magy-muted" aria-label={t('task.locked')} />}
      <div className={cn('flex items-center gap-0.5 shrink-0', REVEAL_ON_HOVER)}>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={isFirst}
          onClick={onMoveUp}
          aria-label={t('task.subtask.moveUp.aria', { title: subtask.title })}
          className="text-magy-muted hover:text-magy-lime-text disabled:opacity-30"
        >
          <ArrowUpIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={isLast}
          onClick={onMoveDown}
          aria-label={t('task.subtask.moveDown.aria', { title: subtask.title })}
          className="text-magy-muted hover:text-magy-lime-text disabled:opacity-30"
        >
          <ArrowDownIcon />
        </Button>
      </div>
    </div>
  );
};
