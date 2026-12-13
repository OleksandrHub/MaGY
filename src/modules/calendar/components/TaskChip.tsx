import React from 'react';
import type { Task } from '@/modules/tasks/types';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { projectColorHex } from '@/modules/projects/store/useProjectStore';
import type { ProjectColor } from '@/modules/projects/types';
import { useT } from '@/i18n/useI18nStore';
import { truncateText } from '@/utils/format';
import { PencilIcon } from 'lucide-react';

// Color of a task block: the bound project's palette color, or the violet
// accent when the task has no project. Uses the first (primary) project.
export const taskColorHex = (task: Task, projectsById: Map<string, { color: ProjectColor }>): string => {
  const project = projectsById.get(getTaskProjectIds(task)[0]);
  return project ? projectColorHex(project.color) : 'var(--color-violet-primary)';
};

const COMPACT_BLOCK_MINUTES = 60;

// A compact colored task chip used in month cells and week/day strips.
// Clicking a chip opens the edit modal for that exact occurrence, so each
// date of a habit series keeps its own subtasks.
export const TaskChip: React.FC<{
  task: Task;
  colorHex: string;
  onDragStart: (e: React.DragEvent) => void;
  onEdit: (task: Task) => void;
  block?: boolean;
}> = ({ task, colorHex, onDragStart, onEdit, block }) => {
  const t = useT();
  const isCompact = block && (task.estimatedMinutes ?? COMPACT_BLOCK_MINUTES) < COMPACT_BLOCK_MINUTES;
  const time = task.scheduledTime
    ? `${task.scheduledTime}${task.estimatedMinutes ? ` · ${task.estimatedMinutes} ${t('calendar.min')}` : ''}`
    : '';
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onClick={() => onEdit(task)}
      title={time ? `${task.title} · ${time}` : task.title}
      className={`group flex items-center gap-1 rounded px-1.5 text-xs leading-tight cursor-pointer active:cursor-grabbing select-none border-l-2 hover:brightness-125 transition-[filter] ${
        task.isCompleted || task.skipped ? 'opacity-50' : ''
      } ${isCompact ? 'h-full w-full overflow-hidden whitespace-nowrap' : block ? 'h-full w-full flex-col items-start justify-start gap-0.5 overflow-hidden whitespace-normal py-1' : 'truncate py-0.5'}`}
      style={{ borderColor: colorHex, backgroundColor: `color-mix(in srgb, ${colorHex} 10%, transparent)` }}
    >
      {task.isCompleted && <span>✓</span>}
      {task.skipped && !task.isCompleted && <span title={t('calendar.taskView.status.skipped')}>⏭</span>}
      <span
        className={`${isCompact ? 'max-w-full shrink-0 truncate font-medium' : block ? 'line-clamp-2 break-words font-medium' : 'truncate'} ${task.isCompleted || task.skipped ? 'line-through' : ''}`}
      >
        {block ? task.title : truncateText(task.title)}
      </span>
      {block && time && <span className={`text-[0.6875rem] opacity-70 ${isCompact ? 'min-w-0 truncate' : ''}`}>{time}</span>}
      <PencilIcon className="size-3 opacity-0 group-hover:opacity-70 shrink-0" />
    </div>
  );
};

interface TaskChipListProps {
  tasks: Task[];
  projectsById: Map<string, { color: ProjectColor }>;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
  onEdit: (task: Task) => void;
  block?: boolean;
}

// Renders a list of TaskChips with the shared color/drag/edit wiring, so the
// month grid, the hour-grid blocks and the no-time strip stay one-liners.
export const TaskChipList: React.FC<TaskChipListProps> = ({
  tasks,
  projectsById,
  onDragStart,
  onEdit,
  block,
}) => (
  <>
    {tasks.map((task) => (
      <TaskChip
        key={task.id}
        task={task}
        block={block}
        colorHex={taskColorHex(task, projectsById)}
        onDragStart={(e) => onDragStart(e, task.id)}
        onEdit={onEdit}
      />
    ))}
  </>
);
