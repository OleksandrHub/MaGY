import React, { useState } from 'react';
import type { Goal } from '@/types';
import { GOAL_PERIODS, useGoalStore } from './store/useGoalStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { goalProgress } from '@/lib/progress';
import { formatDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { GoalModal } from './components/GoalModal';
import { PencilIcon, Trash2Icon, PlusIcon, TargetIcon, Share2Icon } from 'lucide-react';
import { ShareEntityDialog } from '@/modules/community/components/ShareEntityDialog';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { ShareEntityType } from '@/types';
import { cn } from '@/lib/utils';

/** The emoji/label for a goal period, for card badges. */
const periodMeta = (period: Goal['period']) => GOAL_PERIODS.find((p) => p.value === period);

export const GoalsModule: React.FC = () => {
  const t = useT();
  const goals = useGoalStore((state) => state.goals);
  const deleteGoal = useGoalStore((state) => state.deleteGoal);
  const projects = useProjectStore((state) => state.projects);
  const tasks = useTaskStore((state) => state.tasks);
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const communityEnabled = useCommunityEnabled();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | undefined>(undefined);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [sharing, setSharing] = useState<Goal | undefined>(undefined);

  const handleDelete = (goal: Goal) => {
    if (confirm(t('goals.deleteConfirm', { title: goal.title }))) {
      deleteGoal(goal.id);
    }
  };

  const tasksByProject = (projectId: string) =>
    tasks.filter((task) => getTaskProjectIds(task).includes(projectId));

  /** Group the goal's linked projects (their colors give the card its accent). */
  const renderCard = (goal: Goal) => {
    const linked = projects.filter((p) => goal.projectIds.includes(p.id));
    const progress = goalProgress(goal.projectIds, tasksByProject);
    const isOverdue = goal.targetDate ? goal.targetDate < todayDateString() : false;
    const meta = periodMeta(goal.period);
    const accentHex =
      linked.length > 0
        ? linked[0].color === 'lime'
          ? '#C7EA46'
          : linked[0].color === 'violet'
            ? '#BF7CE8'
            : linked[0].color === 'teal'
              ? '#1ABC9C'
              : linked[0].color === 'warning'
                ? '#FDE88A'
                : '#FFCACA'
        : '#BF7CE8';

    return (
      <Card
        key={goal.id}
        className={cn(
          'bg-magy-surface border-magy-border text-magy-text shadow-md overflow-hidden transition-colors',
          isOverdue && !goal.targetDate ? 'border-magy-error/50' : ''
        )}
      >
        <div className="h-1.5" style={{ backgroundColor: accentHex }} />
        <CardContent className="pt-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-2xl shrink-0">{meta?.emoji ?? '🎯'}</span>
              <div className="min-w-0">
                <h3 className="font-heading text-base text-magy-text break-words">{goal.title}</h3>
                <p className="text-[11px] text-magy-muted">
                  {t('goals.linkedCount', { n: linked.length })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {communityEnabled && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setSharing(goal)}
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
                onClick={() => {
                  setEditing(goal);
                  setModalOpen(true);
                }}
                aria-label={t('goals.editAria')}
                className="text-magy-muted hover:text-magy-lime-text"
              >
                <PencilIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => handleDelete(goal)}
                aria-label={t('goals.deleteAria')}
                className="text-magy-muted hover:text-magy-error-text"
              >
                <Trash2Icon />
              </Button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
              {meta?.emoji} {meta ? t(meta.labelKey) : ''}
            </Badge>
            {goal.targetDate && (
              <Badge
                className={
                  isOverdue
                    ? 'bg-magy-error! text-magy-dark-bg! font-bold'
                    : 'bg-magy-surface-2 text-magy-muted border border-magy-violet-primary/40'
                }
              >
                {isOverdue ? '⚠️ ' : '📅 '}
                {formatDateString(goal.targetDate)}
              </Badge>
            )}
            <Badge className="bg-magy-surface-2 text-magy-muted border" style={{ borderColor: accentHex }}>
              {progress}%
            </Badge>
          </div>

          <div className="mt-3 h-2 rounded-full bg-magy-surface-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%`, backgroundColor: accentHex }}
            />
          </div>

          {linked.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {linked.map((project) => (
                <span
                  key={project.id}
                  className="text-[11px] text-magy-muted bg-magy-surface-2 px-2 py-0.5 rounded-full"
                >
                  {project.emoji} {project.name}
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="font-body">
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('goals.title')}</h2>
        <Button
          onClick={() => {
            setEditing(undefined);
            setModalOpen(true);
          }}
          className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold"
        >
          <PlusIcon className="size-4" />
          {t('goals.newGoal')}
        </Button>
      </div>

      {guidedMode && !tipDismissed && (
        <GuidedTip messageKey="goals.tip" onDismiss={() => setTipDismissed(true)} />
      )}

      {goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <TargetIcon className="size-10 text-magy-violet-primary" />
          <p className="text-magy-muted">{t('goals.empty')}</p>
          <p className="text-xs text-magy-muted max-w-sm">{t('goals.emptyHint')}</p>
        </div>
      ) : (
        <Masonry>{goals.map(renderCard)}</Masonry>
      )}

      <GoalModal open={modalOpen} onOpenChange={setModalOpen} goal={editing} />

      {communityEnabled && sharing && (
        <ShareEntityDialog
          open={!!sharing}
          onOpenChange={(open) => !open && setSharing(undefined)}
          entityType={ShareEntityType.Goal}
          entityId={sharing.id}
          entityTitle={sharing.title}
          entityEmoji={periodMeta(sharing.period)?.emoji ?? '🎯'}
        />
      )}
    </div>
  );
};
