import React, { useRef } from 'react';
import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon } from 'lucide-react';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import type { Task } from '../../types';

// #region Component

// Progress bar plus the ordered, draggable subtask list. A subtask is locked
// until every earlier one is done.
export const SubtaskList: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const toggleSubtask = useTaskStore((state) => state.toggleSubtask);
  const moveSubtask = useTaskStore((state) => state.moveSubtask);
  const moveSubtaskToIndex = useTaskStore((state) => state.moveSubtaskToIndex);
  const draggedSubtaskId = useRef<string | null>(null);

  const { subtasks } = task;
  if (subtasks.length === 0) return null;

  const done = subtasks.filter((st) => st.isCompleted).length;
  const percent = Math.round((done / subtasks.length) * 100);

  return (
    <div className="mt-4" onDragOver={(e) => e.preventDefault()}>
      <div className="flex items-center justify-between mb-1.5 text-[11px] text-magy-muted">
        <span>{t('task.subtasks.done', { done, total: subtasks.length })}</span>
        <span>{percent}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden mb-3">
        <div
          className="h-full rounded-full bg-magy-teal-primary transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="pl-6 flex flex-col gap-2 border-l-2 border-magy-violet-primary/30">
        {subtasks.map((st, index) => {
          const isLocked = index > 0 && !subtasks[index - 1].isCompleted && !st.isCompleted;
          const textClass = st.isCompleted
            ? 'line-through text-magy-muted'
            : isLocked
              ? 'text-magy-muted cursor-not-allowed'
              : 'text-magy-text';

          return (
            <div
              key={st.id}
              draggable
              onDragStart={() => {
                draggedSubtaskId.current = st.id;
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
              }}
              onDrop={() => {
                if (draggedSubtaskId.current && draggedSubtaskId.current !== st.id) {
                  moveSubtaskToIndex(task.id, draggedSubtaskId.current, index);
                }
                draggedSubtaskId.current = null;
              }}
              className="flex items-center gap-2 rounded-md hover:bg-magy-surface-hover/40 px-1 -mx-1 cursor-grab active:cursor-grabbing transition-colors duration-200"
            >
              <GripVerticalIcon className="size-4 shrink-0 text-magy-muted" />
              <Checkbox
                checked={st.isCompleted}
                disabled={isLocked}
                onCheckedChange={() => toggleSubtask(task.id, st.id)}
                className="border-magy-teal-primary! data-[state=checked]:bg-magy-teal-primary!"
              />
              <span className={`text-sm font-body flex-1 ${textClass}`}>
                {t('task.step', { n: st.order })}: {st.title} {isLocked && t('task.locked')}
              </span>
              <div className="flex items-center gap-0.5 shrink-0">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={index === 0}
                  onClick={() => moveSubtask(task.id, st.id, 'up')}
                  aria-label={t('task.subtask.moveUp.aria', { title: st.title })}
                  className="text-magy-muted hover:text-magy-lime-text disabled:opacity-30"
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={index === subtasks.length - 1}
                  onClick={() => moveSubtask(task.id, st.id, 'down')}
                  aria-label={t('task.subtask.moveDown.aria', { title: st.title })}
                  className="text-magy-muted hover:text-magy-lime-text disabled:opacity-30"
                >
                  <ArrowDownIcon />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// #endregion
