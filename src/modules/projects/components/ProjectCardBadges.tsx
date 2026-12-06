import { UsersIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Badge } from '@/components/ui/badge';
import { formatShortDateString, todayDateString } from '@/modules/tasks/dateUtils';
import type { Project, ProjectCardDisplay, ProjectCardSharing } from '../types';

const OWNER_ROLE = 'OWNER';

interface ProjectCardBadgesProps {
  project: Project;
  progress: number;
  accentHex: string;
  display: ProjectCardDisplay;
  sharing?: ProjectCardSharing;
}

export const ProjectCardBadges: React.FC<ProjectCardBadgesProps> = ({
  project,
  progress,
  accentHex,
  display,
  sharing,
}) => {
  const t = useT();
  const roleLabel = sharing?.role ? t(`team.role.${sharing.role.toLowerCase()}`) : '';
  const isOverdue = project.deadline !== undefined && project.deadline < todayDateString();

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {sharing && (
        <Badge
          className="bg-magy-violet-primary! text-magy-dark-bg! font-bold"
          title={t('team.sharedBadgeTitle', { role: roleLabel })}
        >
          <UsersIcon className="size-3 inline mr-1" />
          {t('team.shared')}
          {sharing.role && sharing.role !== OWNER_ROLE && ` · ${roleLabel}`}
        </Badge>
      )}
      {project.isArchived && (
        <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
          {t('projects.archived')}
        </Badge>
      )}
      {display.showDeadline && project.deadline && (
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
      {display.showProgress && (
        <Badge className="bg-magy-surface-2 text-magy-muted border" style={{ borderColor: accentHex }}>
          {progress}%
        </Badge>
      )}
    </div>
  );
};
