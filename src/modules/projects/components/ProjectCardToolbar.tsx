import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Share2Icon,
  Trash2Icon,
} from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
    <div className="shrink-0" onClick={(event) => event.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('projects.actions')}
              title={t('projects.actions')}
              className="text-magy-muted hover:text-magy-lime-text"
            >
              <MoreHorizontalIcon />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="min-w-48 bg-magy-surface border border-magy-border text-magy-text">
          <DropdownMenuItem onClick={actions.onEdit}>
            <PencilIcon />
            {t('projects.editAria')}
          </DropdownMenuItem>
          {actions.onShare && (
            <DropdownMenuItem onClick={actions.onShare}>
              <Share2Icon />
              {t('projects.shareAria')}
            </DropdownMenuItem>
          )}
          {reorder && (
            <>
              <DropdownMenuItem disabled={!reorder.canMoveUp} onClick={() => reorder.onMove(MoveDirection.Up)}>
                <ArrowUpIcon />
                {t('projects.moveUpAria')}
              </DropdownMenuItem>
              <DropdownMenuItem disabled={!reorder.canMoveDown} onClick={() => reorder.onMove(MoveDirection.Down)}>
                <ArrowDownIcon />
                {t('projects.moveDownAria')}
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem onClick={actions.onToggleArchive}>
            {project.isArchived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
            {project.isArchived ? t('projects.unarchive') : t('projects.archive')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={actions.onDelete} className="text-magy-error-text">
            <Trash2Icon />
            {t('projects.deleteAria')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
