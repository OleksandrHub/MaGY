import { TimerIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { projectProgress, taskGroupCounts } from '@/lib/progress';
import type { Task } from '@/modules/tasks/types';
import { projectColorHex } from '../store/useProjectStore';
import type {
  Project,
  ProjectCardActions,
  ProjectCardDisplay,
  ProjectCardReorder,
  ProjectCardSharing,
  ProjectWeekProgress,
} from '../types';
import { ProjectCardToolbar } from './ProjectCardToolbar';
import { ProjectCardBadges } from './ProjectCardBadges';

const MINUTES_PER_HOUR = 60;

const hoursOf = (minutes: number) => Math.round((minutes / MINUTES_PER_HOUR) * 10) / 10;

interface ProjectCardProps {
  project: Project;
  tasks: Task[];
  display: ProjectCardDisplay;
  actions: ProjectCardActions;
  sharing?: ProjectCardSharing;
  reorder?: ProjectCardReorder;
  week?: ProjectWeekProgress;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, tasks, display, actions, sharing, reorder, week }) => {
  const t = useT();
  const progress = projectProgress(tasks);
  const counts = taskGroupCounts(tasks);
  const accentHex = projectColorHex(project.color);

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
      <div className="h-1" style={{ backgroundColor: accentHex }} />
      <CardContent className="pt-3 pb-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-2xl shrink-0">{project.emoji}</span>
            <h3 className="font-heading text-base text-magy-text truncate" title={project.name}>
              {project.name}
            </h3>
          </div>
          <ProjectCardToolbar project={project} reorder={reorder} actions={actions} />
        </div>

        <ProjectCardBadges project={project} display={display} sharing={sharing} />

        {display.showProgress && (
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-magy-surface-2 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${progress}%`, backgroundColor: accentHex }}
              />
            </div>
            <span className="text-xs tabular-nums text-magy-muted shrink-0">{progress}%</span>
          </div>
        )}

        {display.showWeeklyTarget && week && week.targetMinutes > 0 && (
          <p className="flex items-center gap-1 text-xs text-magy-muted">
            <TimerIcon className="size-3.5" />
            {t('projects.weekTarget', { done: hoursOf(week.actualMinutes), total: hoursOf(week.targetMinutes) })}
          </p>
        )}

        {display.showTaskStats && (
          <p className="text-xs text-magy-muted">
            {t('projects.progressCounts', { done: counts.done, total: counts.done + counts.active })}
          </p>
        )}
      </CardContent>
    </Card>
  );
};
