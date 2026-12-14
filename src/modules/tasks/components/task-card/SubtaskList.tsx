import { useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { useCustomization } from '@/hooks/useCustomization';
import { useDragReorder } from '@/hooks/useDragReorder';
import { TASKS_CUSTOMIZATION } from '../../customization';
import type { Task } from '../../types';
import { SubtaskRow } from './SubtaskRow';

export const SubtaskList: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const toggleSubtask = useTaskStore((state) => state.toggleSubtask);
  const moveSubtask = useTaskStore((state) => state.moveSubtask);
  const moveSubtaskToIndex = useTaskStore((state) => state.moveSubtaskToIndex);
  const { values } = useCustomization(TASKS_CUSTOMIZATION);
  const [expanded, setExpanded] = useState(false);
  const { draggedId, dropTargetId, getItemProps } = useDragReorder({
    onMove: (sourceId, targetId) =>
      moveSubtaskToIndex(task.id, sourceId, task.subtasks.findIndex((st) => st.id === targetId)),
  });

  const { subtasks } = task;
  if (subtasks.length === 0) return null;

  const done = subtasks.filter((st) => st.isCompleted).length;
  const percent = Math.round((done / subtasks.length) * 100);
  const limit = values.visibleSubtasks;
  const firstOpen = subtasks.findIndex((st) => !st.isCompleted);
  const start = Math.max(0, Math.min(firstOpen < 0 ? 0 : firstOpen, subtasks.length - limit));
  const from = expanded ? 0 : start;
  const to = expanded ? subtasks.length : start + limit;
  const hidden = subtasks.length - Math.min(limit, subtasks.length);

  return (
    <div className="mt-3" onDragOver={(e) => e.preventDefault()}>
      <div className="flex items-center gap-2 mb-2 text-xs text-magy-muted">
        <div className="h-1.5 flex-1 rounded-full bg-magy-surface-2 overflow-hidden" title={`${percent}%`}>
          <div className="h-full rounded-full bg-magy-teal-primary transition-all" style={{ width: `${percent}%` }} />
        </div>
        <span className="tabular-nums shrink-0">{t('task.subtasks.done', { done, total: subtasks.length })}</span>
      </div>
      <div className="flex flex-col gap-1.5">
        {subtasks.slice(from, to).map((st, offset) => {
          const index = from + offset;
          return (
            <SubtaskRow
              key={st.id}
              subtask={st}
              isLocked={index > 0 && !subtasks[index - 1].isCompleted && !st.isCompleted}
              isFirst={index === 0}
              isLast={index === subtasks.length - 1}
              isDragged={draggedId === st.id}
              isDropTarget={dropTargetId === st.id}
              itemProps={getItemProps(st.id)}
              onToggle={() => toggleSubtask(task.id, st.id)}
              onMoveUp={() => moveSubtask(task.id, st.id, 'up')}
              onMoveDown={() => moveSubtask(task.id, st.id, 'down')}
            />
          );
        })}
      </div>
      {hidden > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setExpanded((value) => !value)}
          className="mt-1 h-7 px-1 text-xs text-magy-muted hover:text-magy-lime-text"
        >
          {expanded ? t('task.subtasks.collapse') : t('task.subtasks.more', { n: hidden })}
        </Button>
      )}
    </div>
  );
};
