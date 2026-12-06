import { EyeIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { projectProgress, taskGroupCounts, taskUnitCount } from '@/lib/progress';
import { truncateText } from '@/utils/format';
import type { Task } from '@/modules/tasks/types';
import { PROJECT_COLOR_HEX } from '../store/useProjectStore';
import type {
  Project,
  ProjectCardActions,
  ProjectCardDisplay,
  ProjectCardReorder,
  ProjectCardSharing,
} from '../types';
import { ProjectCardToolbar } from './ProjectCardToolbar';
import { ProjectCardBadges } from './ProjectCardBadges';

interface ProjectCardProps {
  project: Project;
  tasks: Task[];
  display: ProjectCardDisplay;
  actions: ProjectCardActions;
  sharing?: ProjectCardSharing;
  reorder?: ProjectCardReorder;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, tasks, display, actions, sharing, reorder }) => {
  const t = useT();
  const progress = projectProgress(tasks);
  const counts = taskGroupCounts(tasks);
  const accentHex = PROJECT_COLOR_HEX[project.color];

  return (
    <Card
      onClick={actions.onOpen}
      {...reorder?.dragProps}
      className={cn(
        'bg-magy-surface border-magy-border text-magy-text shadow-md overflow-hidden cursor-pointer hover:border-magy-lime-primary/60 transition-colors',
        project.isArchived && 'opacity-70',
        reorder?.isDragging && 'opacity-40',
        reorder?.isDropTarget && 'ring-2 ring-magy-lime-primary border-magy-lime-primary'
      )}
    >
      <div className="h-1.5" style={{ backgroundColor: accentHex }} />
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-2xl shrink-0">{project.emoji}</span>
            <div className="min-w-0">
              <h3 className="font-heading text-base text-magy-text break-words" title={project.name}>
                {truncateText(project.name)}
              </h3>
              {display.showTaskStats && (
                <p className="text-xs text-magy-muted">{t('projects.tasksCount', { n: taskUnitCount(tasks) })}</p>
              )}
            </div>
          </div>
          <ProjectCardToolbar project={project} reorder={reorder} actions={actions} />
        </div>

        <ProjectCardBadges
          project={project}
          progress={progress}
          accentHex={accentHex}
          display={display}
          sharing={sharing}
        />

        {display.showProgress && (
          <div className="mt-3 h-2 rounded-full bg-magy-surface-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%`, backgroundColor: accentHex }}
            />
          </div>
        )}

        <div className="mt-3 text-xs text-magy-muted flex items-center justify-between gap-2">
          <span className="flex items-center gap-1">
            <EyeIcon className="size-3" />
            {t('projects.viewTasks')}
          </span>
          {display.showTaskStats && (
            <span>{t('projects.progressCounts', { done: counts.done, total: counts.done + counts.active })}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
