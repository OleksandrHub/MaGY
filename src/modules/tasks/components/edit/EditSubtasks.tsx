import { useState } from 'react';
import { GripVerticalIcon, PlusIcon, XIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { useDragReorder } from '@/hooks/useDragReorder';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Subtask } from '../../types';
import { MoveButtons } from '../MoveButtons';

interface EditSubtasksProps {
  subtasks: Subtask[];
  onChange: (subtasks: Subtask[]) => void;
}

export const EditSubtasks: React.FC<EditSubtasksProps> = ({ subtasks, onChange }) => {
  const t = useT();
  const [addedId, setAddedId] = useState<string | null>(null);
  const { draggedId, dropTargetId, getItemProps } = useDragReorder({
    onMove: (sourceId, targetId) => {
      const next = subtasks.filter((subtask) => subtask.id !== sourceId);
      const moved = subtasks.find((subtask) => subtask.id === sourceId);
      if (!moved) return;
      next.splice(subtasks.findIndex((subtask) => subtask.id === targetId), 0, moved);
      onChange(next);
    },
  });

  const shift = (index: number, step: number) => {
    const next = [...subtasks];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  };

  const add = () => {
    const id = crypto.randomUUID();
    setAddedId(id);
    onChange([...subtasks, { id, title: '', isCompleted: false, order: subtasks.length + 1 }]);
  };

  return (
    <section>
      <h4 className="mb-2 text-xs font-bold uppercase text-magy-muted">
        {t('create.subtasksLabel')}
        {subtasks.length > 0 && ` · ${subtasks.length}`}
      </h4>
      {subtasks.map((subtask, index) => (
        <div
          key={subtask.id}
          {...getItemProps(subtask.id)}
          className={cn(
            'flex items-center gap-2 border-t border-magy-border py-1',
            draggedId === subtask.id && 'opacity-40',
            dropTargetId === subtask.id && 'border-magy-lime-primary'
          )}
        >
          <GripVerticalIcon className="size-4 shrink-0 cursor-grab text-magy-muted" />
          <span className="w-5 shrink-0 text-xs tabular-nums text-magy-muted">{index + 1}</span>
          <Input
            autoFocus={subtask.id === addedId}
            value={subtask.title}
            onChange={(event) =>
              onChange(subtasks.map((item) => (item.id === subtask.id ? { ...item, title: event.target.value } : item)))
            }
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              add();
            }}
            placeholder={t('create.stepPlaceholder', { n: index + 1 })}
            className={cn(
              'flex-1 border-transparent bg-transparent! text-magy-text',
              subtask.isCompleted && 'line-through text-magy-muted'
            )}
          />
          <MoveButtons
            title={subtask.title}
            isFirst={index === 0}
            isLast={index === subtasks.length - 1}
            onMoveUp={() => shift(index, -1)}
            onMoveDown={() => shift(index, 1)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onChange(subtasks.filter((item) => item.id !== subtask.id))}
            aria-label={t('edit.removeSubtask.aria')}
            className="text-magy-muted hover:text-magy-error-text"
          >
            <XIcon />
          </Button>
        </div>
      ))}
      <Button type="button" variant="ghost" size="sm" onClick={add} className="mt-1 text-magy-teal-text">
        <PlusIcon className="size-4" />
        {t('edit.addStep')}
      </Button>
    </section>
  );
};
