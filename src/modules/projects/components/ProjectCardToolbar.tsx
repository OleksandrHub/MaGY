import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  PencilIcon,
  Share2Icon,
  Trash2Icon,
} from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { MoveDirection } from '@/types/ordering';
import type { Project, ProjectCardActions, ProjectCardReorder } from '../types';

interface ProjectCardToolbarProps {
  project: Project;
  reorder?: ProjectCardReorder;
  actions: ProjectCardActions;
}

export const ProjectCardToolbar: React.FC<ProjectCardToolbarProps> = ({ project, reorder, actions }) => {
  const t = useT();

  return (
    <div className="flex items-center gap-1 shrink-0" onClick={(event) => event.stopPropagation()}>
      {reorder && (
        <>
          <Button
            variant="ghost"
            size="icon-xs"
            disabled={!reorder.canMoveUp}
            onClick={() => reorder.onMove(MoveDirection.Up)}
            aria-label={t('projects.moveUpAria')}
            title={t('projects.moveUpAria')}
            className="text-magy-muted hover:text-magy-lime-text"
          >
            <ChevronUpIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            disabled={!reorder.canMoveDown}
            onClick={() => reorder.onMove(MoveDirection.Down)}
            aria-label={t('projects.moveDownAria')}
            title={t('projects.moveDownAria')}
            className="text-magy-muted hover:text-magy-lime-text"
          >
            <ChevronDownIcon />
          </Button>
        </>
      )}
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={actions.onEdit}
        aria-label={t('projects.editAria')}
        className="text-magy-muted hover:text-magy-lime-text"
      >
        <PencilIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={actions.onToggleArchive}
        aria-label={project.isArchived ? t('projects.unarchive') : t('projects.archive')}
        className="text-magy-muted hover:text-magy-teal-text"
      >
        {project.isArchived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
      </Button>
      {actions.onShare && (
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={actions.onShare}
          aria-label={t('projects.shareAria')}
          className="text-magy-muted hover:text-magy-violet-text"
        >
          <Share2Icon />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={actions.onDelete}
        aria-label={t('projects.deleteAria')}
        className="text-magy-muted hover:text-magy-error-text"
      >
        <Trash2Icon />
      </Button>
    </div>
  );
};
