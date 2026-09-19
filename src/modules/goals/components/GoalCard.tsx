import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PencilIcon, Trash2Icon, Share2Icon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { truncateText } from '@/utils/format';
import { GoalBadges } from './GoalBadges';
import { GoalProgressBar } from './GoalProgressBar';
import { MilestoneList } from './MilestoneList';
import { goalAccent, linkedProjects, periodMeta, sortedMilestones } from '../utils';
import { CARD_CLASS, CHIP_CLASS, DEFAULT_GOAL_EMOJI } from '../types';
import type { GoalCardProps } from '../types';

// #region Component

export const GoalCard: React.FC<GoalCardProps> = ({
  goal,
  projects,
  status,
  communityEnabled,
  onEdit,
  onDelete,
  onShare,
  onToggleMilestone,
  onAddMilestone,
}) => {
  const t = useT();
  const accent = goalAccent(goal, projects);
  const linked = linkedProjects(goal, projects);
  const milestones = sortedMilestones(goal);
  const meta = periodMeta(goal.period);
  const overdue = status.deadline?.isOverdue ?? false;

  return (
    <Card className={cn(CARD_CLASS, overdue && 'border-magy-error/50')}>
      <div className="h-1.5" style={{ backgroundColor: accent }} />
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-2xl shrink-0">{meta?.emoji ?? DEFAULT_GOAL_EMOJI}</span>
            <div className="min-w-0">
              <h3 className="font-heading text-base text-magy-text break-words" title={goal.title}>
                {truncateText(goal.title)}
              </h3>
              {goal.why && (
                <p className="text-[11px] text-magy-muted break-words">{goal.why}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {communityEnabled && (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => onShare(goal)}
                aria-label={t('goals.shareAria')}
                title={t('goals.shareAria')}
                className="text-magy-muted hover:text-magy-violet-text"
              >
                <Share2Icon />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onEdit(goal)}
              aria-label={t('goals.editAria')}
              className="text-magy-muted hover:text-magy-lime-text"
            >
              <PencilIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onDelete(goal)}
              aria-label={t('goals.deleteAria')}
              className="text-magy-muted hover:text-magy-error-text"
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>

        <GoalBadges goal={goal} status={status} accent={accent} />
        <GoalProgressBar status={status} accent={accent} />

        <MilestoneList
          milestones={milestones}
          onToggle={(milestoneId) => onToggleMilestone(goal.id, milestoneId)}
          onAdd={(title) => onAddMilestone(goal.id, title)}
        />

        {status.isEmpty && (
          <p className="mt-3 text-[11px] text-magy-warning-text bg-magy-warning/10 border border-magy-warning/30 rounded-md px-2.5 py-1.5">
            {t('goals.emptyGoalHint')}
          </p>
        )}

        {linked.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {linked.map((project) => (
              <span key={project.id} className={CHIP_CLASS}>
                {project.emoji} {project.name}
              </span>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
