import React, { useEffect, useMemo } from 'react';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { ProjectDetailTab } from '../types';
import { useProjectStore } from '../store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf } from '@/utils/uiState';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { formatShortDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { projectProgress, taskUnitCount } from '@/lib/progress';
import { collapseHabitSeries } from '@/modules/tasks/utils';
import { groupTasksByStatus } from '../utils';
import { ProjectTasks } from './ProjectTasks';
import { ProjectMembers } from '@/modules/team/components/ProjectMembers';
import { ActivityFeed } from '@/modules/team/components/ActivityFeed';
import { MirrorTaskList } from '@/modules/team/components/MirrorTaskList';
import { ProjectChat } from '@/modules/team/components/ProjectChat';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeftIcon,
  PencilIcon,
  ArchiveIcon,
  ArchiveRestoreIcon,
  Share2Icon,
  UsersIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  MessageCircleIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// #region Types

interface ProjectDetailProps {
  projectId: string;
  onBack: () => void;
  // Opens the share dialog for this project.
  onShare: () => void;
  // Opens the project edit dialog.
  onEdit: () => void;
}

// #endregion

// #region Component

export const ProjectDetail: React.FC<ProjectDetailProps> = ({
  projectId,
  onBack,
  onShare,
  onEdit,
}) => {
  const t = useT();
  const project = useProjectStore((state) => state.projects.find((p) => p.id === projectId) ?? null);
  const toggleArchive = useProjectStore((state) => state.toggleArchive);
  const tasks = useTaskStore((state) => state.tasks);
  const authUser = useAuthStore((state) => state.user);
  const shared = useTeamStore((state) => state.sharedProjects.find((p) => p.id === projectId) ?? null);
  const publishTasks = useTeamStore((state) => state.publishTasks);
  const pullMirrorChanges = useTeamStore((state) => state.pullMirrorChanges);
  const logActivity = useTeamStore((state) => state.logActivity);
  const subscribeProject = useTeamStore((state) => state.subscribeProject);
  const unsubscribeProject = useTeamStore((state) => state.unsubscribeProject);
  const communityEnabled = useCommunityEnabled();

  const [tab, setTab] = usePersistedState<ProjectDetailTab>('projects.detail.tab', ProjectDetailTab.Tasks, isOneOf(ProjectDetailTab));

  const myRole = shared?.roles[authUser?.uid ?? ''];
  const isOwner = myRole === 'OWNER';

  const projectTasks = useMemo(
    () =>
      project
        ? tasks.filter((task) => getTaskProjectIds(task).includes(project.id))
        : [],
    [tasks, project]
  );
  const taskCount = useMemo(() => taskUnitCount(projectTasks), [projectTasks]);
  const groups = useMemo(
    () => groupTasksByStatus(collapseHabitSeries(projectTasks)),
    [projectTasks]
  );
  const progress = useMemo(() => projectProgress(projectTasks), [projectTasks]);

  const memberNames = useMemo(
    () => new Map((shared?.members ?? []).map((m) => [m.uid, m.displayName])),
    [shared]
  );

  // Live team data (activity, mirror tasks, chat) while the detail is open.
  useEffect(() => {
    if (!shared) return;
    subscribeProject(projectId);
    return () => unsubscribeProject();
  }, [projectId, shared, subscribeProject, unsubscribeProject]);

  // Team sync for an owner: publish local tasks to the mirror and pull
  // member-side changes back on every task change while the view is open.
  useEffect(() => {
    if (!project || !shared || !isOwner) return;
    void pullMirrorChanges(project.id);
    // Track which tasks were just completed so the owner's work lands in the feed.
    let previous = new Map(useTaskStore.getState().tasks.map((task) => [task.id, task]));
    const publish = () => {
      const current = useTaskStore.getState().tasks;
      const visible = current.filter((task) => getTaskProjectIds(task).includes(project.id));
      void publishTasks(project.id, visible);
      // Log owner-side completions (member toggles are logged by the team store).
      current.forEach((task) => {
        const before = previous.get(task.id);
        if (task.isCompleted && before && !before.isCompleted && getTaskProjectIds(task).includes(project.id)) {
          void logActivity(project.id, { action: 'TASK_COMPLETED', entityName: task.title });
        }
      });
      previous = new Map(current.map((task) => [task.id, task]));
    };
    publish();
    const unsub = useTaskStore.subscribe((state, prev) => {
      if (state.tasks !== prev.tasks) publish();
    });
    return () => unsub();
  }, [project, shared, isOwner, publishTasks, pullMirrorChanges, logActivity]);

  if (!project && !shared) return null;

  const name = project?.name ?? shared?.name ?? '';
  const emoji = project?.emoji ?? shared?.emoji ?? '';
  const deadline = project?.deadline ?? shared?.deadline;
  const isArchived = project?.isArchived ?? false;
  const isOverdue = deadline ? deadline < todayDateString() : false;

  const handleToggleArchive = () => {
    if (!project) return;
    const key = project.isArchived ? 'projects.unarchiveConfirm' : 'projects.archiveConfirm';
    if (taskCount === 0 || confirm(t(key, { name: project.name, n: taskCount }))) {
      toggleArchive(project.id);
    }
  };

  const tabs: { value: ProjectDetailTab; labelKey: string; icon: React.ReactNode }[] = [
    { value: ProjectDetailTab.Overview, labelKey: 'projects.tabs.overview', icon: <LayoutDashboardIcon className="size-4" /> },
    { value: ProjectDetailTab.Tasks, labelKey: 'projects.tabs.tasks', icon: <ListTodoIcon className="size-4" /> },
    { value: ProjectDetailTab.Members, labelKey: 'projects.tabs.members', icon: <UsersIcon className="size-4" /> },
  ];
  if (shared) {
    tabs.push({ value: ProjectDetailTab.Chat, labelKey: 'projects.tabs.chat', icon: <MessageCircleIcon className="size-4" /> });
  }

  const statChips: { labelKey: string; value: number; className: string }[] = project
    ? [
        { labelKey: 'projects.overview.total', value: taskCount, className: 'text-magy-text' },
        { labelKey: 'projects.taskGroup.todo', value: groups.todo.length, className: 'text-magy-teal-text' },
        { labelKey: 'projects.taskGroup.overdue', value: groups.overdue.length, className: 'text-magy-error-text' },
        { labelKey: 'projects.taskGroup.done', value: groups.done.length, className: 'text-magy-muted' },
      ]
    : [];

  return (
    <div className="font-body">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 flex items-center gap-1 text-sm text-magy-muted hover:text-magy-lime-text cursor-pointer"
      >
        <ArrowLeftIcon className="size-4" />
        {t('projects.back')}
      </button>

      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <span className="text-3xl">{emoji}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-heading text-magy-lime-text break-words">{name}</h2>
          <p className="text-xs text-magy-muted">
            {project
              ? `${t('projects.tasksCount', { n: taskCount })} · ${progress}%`
              : `${t('team.sharedByOwner')} · ${t('team.membersCount', { n: shared?.members.length ?? 0 })}`}
          </p>
        </div>
        {project && (
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={onEdit}
              aria-label={t('projects.editAria')}
              className="text-magy-muted hover:text-magy-lime-text"
            >
              <PencilIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={handleToggleArchive}
              aria-label={project.isArchived ? t('projects.unarchive') : t('projects.archive')}
              className="text-magy-muted hover:text-magy-teal-text"
            >
              {project.isArchived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
            </Button>
            {communityEnabled && (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={onShare}
                aria-label={t('projects.shareAria')}
                className="text-magy-muted hover:text-magy-violet-text"
              >
                <Share2Icon />
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {shared && (
          <Badge
            className="bg-magy-violet-primary! text-magy-dark-bg! font-bold"
            title={t('team.sharedBadgeTitle', { role: myRole ? t(`team.role.${myRole.toLowerCase()}`) : '' })}
          >
            <UsersIcon className="size-3 inline mr-1" />
            {t('team.shared')}
            {myRole && myRole !== 'OWNER' && ` · ${t(`team.role.${myRole.toLowerCase()}`)}`}
          </Badge>
        )}
        {isArchived && (
          <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
            {t('projects.archived')}
          </Badge>
        )}
        {deadline && (
          <Badge
            className={
              isOverdue
                ? 'bg-magy-error! text-magy-dark-bg! font-bold'
                : 'bg-magy-surface-2 text-magy-muted border border-magy-violet-primary/40'
            }
          >
            {isOverdue ? '⚠️ ' : '📅 '}
            {t('projects.deadlineShort')} {formatShortDateString(deadline)}
          </Badge>
        )}
      </div>

      <Tabs
        value={tabs.some((item) => item.value === tab) ? tab : ProjectDetailTab.Tasks}
        onValueChange={(value) => setTab(value as ProjectDetailTab)}
        className="w-full"
      >
        <TabsList className="bg-magy-surface-2 border border-magy-border mb-4 h-auto flex-wrap">
          {tabs.map((item) => (
            <TabsTrigger
              key={item.value}
              value={item.value}
              className={cn(
                'flex items-center gap-1.5 text-magy-muted',
                'data-[state=active]:bg-magy-surface data-[state=active]:text-magy-lime-text data-[state=active]:shadow-sm'
              )}
            >
              {item.icon}
              {t(item.labelKey)}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={ProjectDetailTab.Overview} className="mt-0">
          {project && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {statChips.map((chip) => (
                  <div
                    key={chip.labelKey}
                    className="rounded-lg border border-magy-border bg-magy-surface px-3 py-2"
                  >
                    <p className={cn('text-xl font-bold tabular-nums', chip.className)}>
                      {chip.value}
                    </p>
                    <p className="text-[11px] text-magy-muted">{t(chip.labelKey)}</p>
                  </div>
                ))}
              </div>
              <div>
                <div className="h-2 rounded-full bg-magy-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-magy-lime-primary"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-magy-muted">
                  {t('projects.overview.progress', { n: progress })}
                </p>
              </div>
            </div>
          )}
          {shared && (
            <div className={cn(project && 'mt-4')}>
              <ActivityFeed projectId={projectId} />
            </div>
          )}
        </TabsContent>

        <TabsContent value={ProjectDetailTab.Tasks} className="mt-0">
          {project ? (
            <ProjectTasks key={project.id} projectId={project.id} isArchived={project.isArchived} />
          ) : (
            <MirrorTaskList projectId={projectId} />
          )}
        </TabsContent>

        <TabsContent value={ProjectDetailTab.Members} className="mt-0">
          {shared ? (
            <ProjectMembers projectId={projectId} onAddMembers={onShare} />
          ) : (
            <div className="flex flex-col items-start gap-2 rounded-lg border border-magy-border bg-magy-surface p-4">
              <p className="text-sm text-magy-muted">{t('projects.shareFirst')}</p>
              {communityEnabled && (
                <Button
                  size="sm"
                  onClick={onShare}
                  className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
                >
                  <Share2Icon className="size-4" />
                  {t('team.shareTitle')}
                </Button>
              )}
            </div>
          )}
        </TabsContent>

        {shared && (
          <TabsContent value={ProjectDetailTab.Chat} className="mt-0">
            <ProjectChat
              projectId={projectId}
              memberUids={shared.memberUids}
              memberNames={memberNames}
            />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

// #endregion
