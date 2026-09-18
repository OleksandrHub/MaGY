import React, { useEffect, useState } from 'react';
import type { Project } from './types';
import type { Task } from '@/modules/tasks/types';
import { PROJECT_COLOR_HEX, useProjectStore } from './store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { TeamPanel } from '@/modules/team/components/TeamPanel';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { formatShortDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProjectModal } from './components/ProjectModal';
import { ShareDialog } from './components/ShareDialog';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { TaskCard } from '@/modules/tasks/components/TaskCard';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { PencilIcon, Trash2Icon, ArchiveIcon, ArchiveRestoreIcon, PlusIcon, ArrowLeftIcon, EyeIcon, Share2Icon, UsersIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { projectProgress } from '@/lib/progress';

export const ProjectsModule: React.FC = () => {
  const t = useT();
  const projects = useProjectStore((state) => state.projects);
  const toggleArchive = useProjectStore((state) => state.toggleArchive);
  const deleteProject = useProjectStore((state) => state.deleteProject);
  const tasks = useTaskStore((state) => state.tasks);
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const authUser = useAuthStore((state) => state.user);
  const sharedProjects = useTeamStore((state) => state.sharedProjects);
  const publishTasks = useTeamStore((state) => state.publishTasks);
  const pullMirrorChanges = useTeamStore((state) => state.pullMirrorChanges);
  const logActivity = useTeamStore((state) => state.logActivity);
  const communityEnabled = useCommunityEnabled();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | undefined>(undefined);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<Project | undefined>(undefined);

  const handleDelete = (project: Project) => {
    if (confirm(t('projects.deleteConfirm', { name: project.name }))) {
      deleteProject(project.id);
    }
  };

  const active = projects.filter((p) => !p.isArchived);
  const archived = projects.filter((p) => p.isArchived);

  const projectTasksOf = (tasks: Task[], projectId: string) =>
    tasks.filter((task) => getTaskProjectIds(task).includes(projectId));

  const renderCard = (project: Project) => {
    const projectTasks = projectTasksOf(tasks, project.id);
    const progress = projectProgress(projectTasks);
    const isOverdue = project.deadline ? project.deadline < todayDateString() : false;
    const hex = PROJECT_COLOR_HEX[project.color];
    const isShared = sharedProjects.some((p) => p.id === project.id);
    const myRole = sharedProjects.find((p) => p.id === project.id)?.roles[authUser?.uid ?? ''];

    return (
      <Card
        key={project.id}
        onClick={() => setSelectedId(project.id)}
        className={cn(
          'bg-magy-surface border-magy-border text-magy-text shadow-md overflow-hidden cursor-pointer hover:border-magy-lime-primary/60 transition-colors',
          project.isArchived && 'opacity-70'
        )}
      >
        <div className="h-1.5" style={{ backgroundColor: hex }} />
        <CardContent className="pt-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-2xl shrink-0">{project.emoji}</span>
              <div className="min-w-0">
                <h3 className="font-heading text-base text-magy-text break-words">{project.name}</h3>
                <p className="text-[11px] text-magy-muted">
                  {t('projects.tasksCount', { n: projectTasks.length })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditing(project);
                  setModalOpen(true);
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
                  toggleArchive(project.id);
                }}
                aria-label={project.isArchived ? t('projects.unarchive') : t('projects.archive')}
                className="text-magy-muted hover:text-magy-teal-text"
              >
                {project.isArchived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
              </Button>
              {communityEnabled && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShareTarget(project);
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
                  handleDelete(project);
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

          <div className="mt-3 text-[11px] text-magy-muted flex items-center gap-1">
            <EyeIcon className="size-3" />
            {t('projects.viewTasks')}
          </div>
        </CardContent>
      </Card>
    );
  };

  /** Detail view: tasks belonging to the selected project, manageable inline. */
  const selected = projects.find((p) => p.id === selectedId) ?? null;
  /** A shared project I'm a member of but don't have locally (owner's device). */
  const selectedShared = !selected
    ? sharedProjects.find((p) => p.id === selectedId) ?? null
    : null;
  const selectedIsShared = selected ? sharedProjects.some((p) => p.id === selected.id) : false;
  const selectedIsOwner =
    !!selected && sharedProjects.find((p) => p.id === selected.id)?.ownerId === authUser?.uid;

  /**
   * Team sync for the owner: when a shared project's detail is open, publish
   * the local tasks to the team mirror and pull member-side changes back.
   * Re-publishes whenever the task list changes while the view is open.
   */
  useEffect(() => {
    if (!selected || !selectedIsShared || !selectedIsOwner) return;
    void pullMirrorChanges(selected.id);
    /** Track which tasks were just completed so the owner's work lands in the feed. */
    let previous = new Map(useTaskStore.getState().tasks.map((task) => [task.id, task]));
    const publish = () => {
      const current = useTaskStore.getState().tasks;
      const projectTasks = current.filter((task) => getTaskProjectIds(task).includes(selected.id));
      void publishTasks(selected.id, projectTasks);
      // Log owner-side completions (member toggles are logged by the team store).
      current.forEach((task) => {
        const before = previous.get(task.id);
        if (task.isCompleted && before && !before.isCompleted && getTaskProjectIds(task).includes(selected.id)) {
          void logActivity(selected.id, { action: 'TASK_COMPLETED', entityName: task.title });
        }
      });
      previous = new Map(current.map((task) => [task.id, task]));
    };
    publish();
    const unsub = useTaskStore.subscribe((state, prev) => {
      if (state.tasks !== prev.tasks) publish();
    });
    return () => unsub();
  }, [selected?.id, selectedIsShared, selectedIsOwner, publishTasks, pullMirrorChanges, logActivity]);

  if (selected) {
    /** Sort by due date (undated last), completed tasks at the bottom. */
    const projectTasks = tasks
      .filter((task) => getTaskProjectIds(task).includes(selected.id))
      .sort((a, b) => {
        if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
        if (!a.dueDate && !b.dueDate) return b.createdAt.localeCompare(a.createdAt);
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    return (
      <div className="font-body">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="mb-4 flex items-center gap-1 text-sm text-magy-muted hover:text-magy-lime-text cursor-pointer"
        >
          <ArrowLeftIcon className="size-4" />
          {t('projects.back')}
        </button>

        <div className="flex items-center gap-3 mb-6">
          <span className="text-3xl">{selected.emoji}</span>
          <div>
            <h2 className="text-2xl font-heading text-magy-lime-text break-words">{selected.name}</h2>
            <p className="text-xs text-magy-muted">
              {t('projects.tasksCount', { n: projectTasks.length })} · {projectProgress(projectTasks)}%
            </p>
          </div>
        </div>

        {projectTasks.length === 0 ? (
          <p className="text-magy-muted">{t('projects.tasksEmpty')}</p>
        ) : (
          <Masonry>{projectTasks.map((task) => <TaskCard key={task.id} task={task} />)}</Masonry>
        )}

        {selectedIsShared && <div className="mt-6"><TeamPanel projectId={selected.id} /></div>}
      </div>
    );
  }

  /** Remote shared project (member view): no local tasks — show team data. */
  if (selectedShared) {
    return (
      <div className="font-body">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="mb-4 flex items-center gap-1 text-sm text-magy-muted hover:text-magy-lime-text cursor-pointer"
        >
          <ArrowLeftIcon className="size-4" />
          {t('projects.back')}
        </button>

        <div className="flex items-center gap-3 mb-6">
          <span className="text-3xl">{selectedShared.emoji}</span>
          <div>
            <h2 className="text-2xl font-heading text-magy-lime-text break-words">
              {selectedShared.name}
            </h2>
            <p className="text-xs text-magy-muted">
              {t('team.sharedByOwner')} · {selectedShared.members.length} {t('team.membersTitle').toLowerCase()}
            </p>
          </div>
        </div>

        <TeamPanel projectId={selectedShared.id} />
      </div>
    );
  }

  return (
    <div className="font-body">
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('projects.title')}</h2>
        <Button
          onClick={() => {
            setEditing(undefined);
            setModalOpen(true);
          }}
          className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold"
        >
          <PlusIcon className="size-4" />
          {t('projects.newProject')}
        </Button>
      </div>

      {guidedMode && !tipDismissed && (
        <GuidedTip messageKey="projects.tip" onDismiss={() => setTipDismissed(true)} />
      )}

      {/* Shared with me: projects from other owners' devices (no local copy). */}
      {(() => {
        const remote = sharedProjects.filter(
          (p) => p.ownerId !== authUser?.uid && !projects.some((local) => local.id === p.id)
        );
        if (remote.length === 0) return null;
        return (
          <div className="mb-6">
            <h3 className="text-lg font-heading text-magy-violet-text mb-3">
              {t('team.sharedWithMe')}
            </h3>
            <Masonry>
              {remote.map((shared) => (
                <Card
                  key={shared.id}
                  onClick={() => setSelectedId(shared.id)}
                  className="bg-magy-surface border-magy-border text-magy-text shadow-md overflow-hidden cursor-pointer hover:border-magy-violet-primary/60 transition-colors"
                >
                  <div className="h-1.5" style={{ backgroundColor: PROJECT_COLOR_HEX[shared.color as keyof typeof PROJECT_COLOR_HEX] ?? '#BF7CE8' }} />
                  <CardContent className="p-6 flex flex-col gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-2xl shrink-0">{shared.emoji}</span>
                      <div className="min-w-0">
                        <h3 className="font-heading text-base text-magy-text break-words">{shared.name}</h3>
                        <p className="text-[11px] text-magy-muted">
                          {t('team.membersCount', { n: shared.members.length })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-magy-muted">
                      <UsersIcon className="size-3" />
                      {shared.members
                        .filter((m) => m.uid !== shared.ownerId)
                        .map((m) => m.avatarEmoji)
                        .join(' ')}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </Masonry>
          </div>
        );
      })()}

      {active.length === 0 && archived.length === 0 ? (
        <p className="text-magy-muted">{t('projects.noProjects')}</p>
      ) : (
        <Masonry>
          {active.map(renderCard)}
          {archived.map(renderCard)}
        </Masonry>
      )}

      <ProjectModal open={modalOpen} onOpenChange={setModalOpen} project={editing} />
      {communityEnabled && (
        <ShareDialog
          open={shareTarget !== undefined}
          onOpenChange={(open) => {
            if (!open) setShareTarget(undefined);
          }}
          entityId={shareTarget?.id ?? ''}
          entityName={shareTarget?.name ?? ''}
        />
      )}
    </div>
  );
};
