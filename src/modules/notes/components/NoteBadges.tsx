import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { PinIcon } from 'lucide-react';
import type { NoteBadgesProps } from '../types';

// #region Component

export const NoteBadges: React.FC<NoteBadgesProps> = ({ projectId, taskId, pinned }) => {
  const t = useT();
  const project = useProjectStore((state) =>
    state.projects.find((item) => item.id === projectId && !item.isArchived)
  );
  const task = useTaskStore((state) => state.tasks.find((item) => item.id === taskId));

  if (!project && !task && !pinned) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-1">
      {pinned && (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-magy-note-accent bg-magy-note-chip px-2 py-0.5 rounded-full">
          <PinIcon className="size-3" />
          {t('notes.pinnedBadge')}
        </span>
      )}
      {project && (
        <span className="text-[11px] text-magy-note-muted bg-magy-note-chip px-2 py-0.5 rounded-full">
          {project.emoji} {project.name}
        </span>
      )}
      {task && (
        <span className="text-[11px] text-magy-note-muted bg-magy-note-chip px-2 py-0.5 rounded-full truncate max-w-[180px]">
          ☑ {task.title}
        </span>
      )}
    </div>
  );
};

// #endregion
