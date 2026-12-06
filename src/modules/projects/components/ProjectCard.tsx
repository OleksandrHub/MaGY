import React from 'react';
import type { Project } from '../types';
import type { Task } from '@/modules/tasks/types';
import { PROJECT_COLOR_HEX } from '../store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import { formatShortDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  PencilIcon,
  Trash2Icon,
  ChevronUpIcon,
  ChevronDownIcon,
  ArchiveIcon,
  ArchiveRestoreIcon,
  EyeIcon,
  Share2Icon,
  UsersIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { projectProgress, taskGroupCounts, taskUnitCount } from '@/lib/progress';
import { truncateText } from '@/utils/format';
import type { DragReorderItemProps } from '@/hooks/types';
import { MoveDirection } from '@/types/ordering';

interface ProjectCardProps {
  project: Project;
  projectTasks: Task[];
  isShared: boolean;
  myRole?: string;
  showShare: boolean;
  showMoveButtons: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  isDragging: boolean;
  isDragOver: boolean;
  dragProps: DragReorderItemProps;
  onOpen: () => void;
  onEdit: () => void;
  onToggleArchive: () => void;
  onShare: () => void;
  onDelete: () => void;
  onMove: (direction: MoveDirection) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  projectTasks,
  isShared,
  myRole,
  showShare,
  showMoveButtons,
  canMoveUp,
  canMoveDown,
  isDragging,
  isDragOver,
  dragProps,
  onOpen,
  onEdit,
  onToggleArchive,
  onShare,
  onDelete,
  onMove,
}) => {
  const t = useT();
  const progress = projectProgress(projectTasks);
  const counts = taskGroupCounts(projectTasks);
  const isOverdue = project.deadline ? project.deadline < todayDateString() : false;
  const hex = PROJECT_COLOR_HEX[project.color];

  return (
    <Card
      onClick={onOpen}
      {...dragProps}
      className={cn(
        'bg-magy-surface border-magy-border text-magy-text shadow-md overflow-hidden cursor-pointer hover:border-magy-lime-primary/60 transition-colors',
        project.isArchived && 'opacity-70',
        isDragging && 'opacity-40',
        isDragOver && 'ring-2 ring-magy-lime-primary border-magy-lime-primary'
      )}
    >
      <div className="h-1.5" style={{ backgroundColor: hex }} />
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-2xl shrink-0">{project.emoji}</span>
            <div className="min-w-0">
              <h3 className="font-heading text-base text-magy-text break-words" title={project.name}>
                {truncateText(project.name)}
              </h3>
              <p className="text-xs text-magy-muted">
                {t('projects.tasksCount', { n: taskUnitCount(projectTasks) })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {showMoveButtons && (
              <>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={!canMoveUp}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMove(MoveDirection.Up);
                  }}
                  aria-label={t('projects.moveUpAria')}
                  title={t('projects.moveUpAria')}
                  className="text-magy-muted hover:text-magy-lime-text"
                >
                  <ChevronUpIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={!canMoveDown}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMove(MoveDirection.Down);
                  }}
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
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              aria-label={t('projects.editAria')}
              className="text-magy-muted hover:text-magy-lime-text"
            >
              <PencilIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={(e) => {
                e.stopPropagation();
                onToggleArchive();
              }}
              aria-label={project.isArchived ? t('projects.unarchive') : t('projects.archive')}
              className="text-magy-muted hover:text-magy-teal-text"
            >
              {project.isArchived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
            </Button>
            {showShare && (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={(e) => {
                  e.stopPropagation();
                  onShare();
                }}
                aria-label={t('projects.shareAria')}
                className="text-magy-muted hover:text-magy-violet-text"
              >
                <Share2Icon />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              aria-label={t('projects.deleteAria')}
              className="text-magy-muted hover:text-magy-error-text"
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {isShared && (
            <Badge
              className="bg-magy-violet-primary! text-magy-dark-bg! font-bold"
              title={t('team.sharedBadgeTitle', { role: myRole ? t(`team.role.${myRole.toLowerCase()}`) : '' })}
            >
              <UsersIcon className="size-3 inline mr-1" />
              {t('team.shared')}
              {myRole && myRole !== 'OWNER' && ` · ${t(`team.role.${myRole.toLowerCase()}`)}`}
            </Badge>
          )}
          {project.isArchived && (
            <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
              {t('projects.archived')}
            </Badge>
          )}
          {project.deadline && (
            <Badge
              className={
                isOverdue
                  ? 'bg-magy-error! text-magy-dark-bg! font-bold'
                  : 'bg-magy-surface-2 text-magy-muted border border-magy-violet-primary/40'
              }
            >
              {isOverdue ? '⚠️ ' : '📅 '}
              {t('projects.deadlineShort')} {formatShortDateString(project.deadline)}
            </Badge>
          )}
          <Badge
            className="bg-magy-surface-2 text-magy-muted border"
            style={{ borderColor: hex }}
          >
            {progress}%
          </Badge>
        </div>

        <div className="mt-3 h-2 rounded-full bg-magy-surface-2 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${progress}%`, backgroundColor: hex }}
          />
        </div>

        <div className="mt-3 text-xs text-magy-muted flex items-center justify-between gap-2">
          <span className="flex items-center gap-1">
            <EyeIcon className="size-3" />
            {t('projects.viewTasks')}
          </span>
          <span>
            {t('projects.progressCounts', {
              done: counts.done,
              total: counts.done + counts.active,
            })}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};
