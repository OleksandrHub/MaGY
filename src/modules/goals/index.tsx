import { useMemo, useState } from 'react';
import type { Goal } from '@/types';
import { useGoalStore } from './store/useGoalStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf } from '@/utils/uiState';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { Button } from '@/components/ui/button';
import { PlusIcon, TargetIcon } from 'lucide-react';
import { ShareEntityDialog } from '@/modules/community/components/ShareEntityDialog';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { ShareEntityType } from '@/types';
import { GoalCard } from './components/GoalCard';
import { GoalModal } from './components/GoalModal';
import { GoalSortSwitch } from './components/GoalSortSwitch';
import { DeleteGoalDialog } from './components/DeleteGoalDialog';
import { periodMeta, sortGoals, statusOf } from './utils';
import { DEFAULT_GOAL_EMOJI, GoalSort } from './types';

// #region Component

export const GoalsModule: React.FC = () => {
  const t = useT();
  const goals = useGoalStore((state) => state.goals);
  const deleteGoal = useGoalStore((state) => state.deleteGoal);
  const addMilestone = useGoalStore((state) => state.addMilestone);
  const toggleMilestone = useGoalStore((state) => state.toggleMilestone);
  const projects = useProjectStore((state) => state.projects);
  const tasks = useTaskStore((state) => state.tasks);
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const communityEnabled = useCommunityEnabled();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | undefined>(undefined);
  const [deleting, setDeleting] = useState<Goal | undefined>(undefined);
  const [sharing, setSharing] = useState<Goal | undefined>(undefined);
  const [sort, setSort] = usePersistedState<GoalSort>('goals.sort', GoalSort.Deadline, isOneOf(GoalSort));
  const [tipDismissed, setTipDismissed] = useState(false);

  const statuses = useMemo(() => {
    const tasksByProject = (projectId: string) =>
      tasks.filter((task) => getTaskProjectIds(task).includes(projectId));
    return new Map(goals.map((goal) => [goal.id, statusOf(goal, tasksByProject)]));
  }, [goals, tasks]);

  const visibleGoals = useMemo(
    () => sortGoals(goals, sort, statuses),
    [goals, sort, statuses]
  );

  const openEditor = (goal?: Goal) => {
    setEditing(goal);
    setModalOpen(true);
  };

  const confirmDelete = () => {
    if (deleting) deleteGoal(deleting.id);
    setDeleting(undefined);
  };

  return (
    <div className="font-body">
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('goals.title')}</h2>
        <div className="flex items-center gap-2 flex-wrap">
          {goals.length > 1 && <GoalSortSwitch value={sort} onChange={setSort} />}
          <Button
            onClick={() => openEditor(undefined)}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold"
          >
            <PlusIcon className="size-4" />
            {t('goals.newGoal')}
          </Button>
        </div>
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
        <Masonry>
          {visibleGoals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              projects={projects}
              status={statuses.get(goal.id)!}
              communityEnabled={communityEnabled}
              onEdit={openEditor}
              onDelete={setDeleting}
              onShare={setSharing}
              onToggleMilestone={toggleMilestone}
              onAddMilestone={addMilestone}
            />
          ))}
        </Masonry>
      )}

      <GoalModal
        key={modalOpen ? (editing?.id ?? 'new') : 'closed'}
        open={modalOpen}
        onOpenChange={setModalOpen}
        goal={editing}
      />

      <DeleteGoalDialog
        goal={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(undefined)}
      />

      {communityEnabled && sharing && (
        <ShareEntityDialog
          open={sharing !== undefined}
          onOpenChange={(open) => !open && setSharing(undefined)}
          entityType={ShareEntityType.Goal}
          entityId={sharing.id}
          entityTitle={sharing.title}
          entityEmoji={periodMeta(sharing.period)?.emoji ?? DEFAULT_GOAL_EMOJI}
        />
      )}
    </div>
  );
};

// #endregion
