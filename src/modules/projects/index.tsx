import React, { useRef, useState } from 'react';
import type { Project } from './types';
import type { Task } from '@/modules/tasks/types';
import { PROJECT_COLOR_HEX, useProjectStore } from './store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isString } from '@/utils/uiState';
import { formatShortDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProjectModal } from './components/ProjectModal';
import { ShareDialog } from './components/ShareDialog';
import { ProjectDetail } from './components/ProjectDetail';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { PencilIcon, Trash2Icon, ChevronUpIcon, ChevronDownIcon, ArchiveIcon, ArchiveRestoreIcon, PlusIcon, EyeIcon, Share2Icon, UsersIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { projectProgress, taskGroupCounts, taskUnitCount } from '@/lib/progress';
import { truncateText } from '@/utils/format';

export const ProjectsModule: React.FC = () => {
  const t = useT();
  const projects = useProjectStore((state) => state.projects);
  const toggleArchive = useProjectStore((state) => state.toggleArchive);
  const deleteProject = useProjectStore((state) => state.deleteProject);
  const moveProject = useProjectStore((state) => state.moveProject);
  const moveProjectStep = useProjectStore((state) => state.moveProjectStep);
  const tasks = useTaskStore((state) => state.tasks);
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const authUser = useAuthStore((state) => state.user);
  const sharedProjects = useTeamStore((state) => state.sharedProjects);
  const communityEnabled = useCommunityEnabled();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | undefined>(undefined);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [selectedId, setSelectedId] = usePersistedState<string | null>('projects.selected', null, isString);
  const [shareTarget, setShareTarget] = useState<Project | undefined>(undefined);

  const draggedId = useRef<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const handleDelete = (project: Project) => {
    if (confirm(t('projects.deleteConfirm', { name: project.name }))) {
      deleteProject(project.id);
    }
  };

  // Archiving also archives the project's tasks (and unarchiving restores
  // them), so the toggle asks for confirmation when tasks are involved.
  const handleToggleArchive = (project: Project) => {
    const count = taskUnitCount(projectTasksOf(tasks, project.id));
    const key = project.isArchived ? 'projects.unarchiveConfirm' : 'projects.archiveConfirm';
    if (count === 0 || confirm(t(key, { name: project.name, n: count }))) {
      toggleArchive(project.id);
    }
  };

  const active = projects.filter((p) => !p.isArchived);
  const archived = projects.filter((p) => p.isArchived);

  const projectTasksOf = (tasks: Task[], projectId: string) =>
    tasks.filter((task) => getTaskProjectIds(task).includes(projectId));

  const renderCard = (project: Project) => {
    const group = project.isArchived ? archived : active;
    const groupIndex = group.findIndex((p) => p.id === project.id);
    const isFirst = groupIndex === 0;
    const isLast = groupIndex === group.length - 1;
    const canDropHere = (id: string | null) =>
      id !== null && id !== project.id && projects.find((p) => p.id === id)?.isArchived === project.isArchived;
    const projectTasks = projectTasksOf(tasks, project.id);
    const progress = projectProgress(projectTasks);
    const counts = taskGroupCounts(projectTasks);
    const isOverdue = project.deadline ? project.deadline < todayDateString() : false;
    const hex = PROJECT_COLOR_HEX[project.color];
    const isShared = sharedProjects.some((p) => p.id === project.id);
    const myRole = sharedProjects.find((p) => p.id === project.id)?.roles[authUser?.uid ?? ''];

    return (
      <Card
        key={project.id}
        onClick={() => setSelectedId(project.id)}
        draggable
        onDragStart={(e) => {
          draggedId.current = project.id;
          setDraggingId(project.id);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', project.id);
        }}
        onDragOver={(e) => {
          if (!canDropHere(draggedId.current)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (dragOverId !== project.id) setDragOverId(project.id);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null) && dragOverId === project.id) {
            setDragOverId(null);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (canDropHere(draggedId.current)) moveProject(draggedId.current!, project.id);
          draggedId.current = null;
          setDraggingId(null);
          setDragOverId(null);
        }}
        onDragEnd={() => {
          draggedId.current = null;
          setDraggingId(null);
          setDragOverId(null);
        }}
        className={cn(
          'bg-magy-surface border-magy-border text-magy-text shadow-md overflow-hidden cursor-pointer hover:border-magy-lime-primary/60 transition-colors',
          project.isArchived && 'opacity-70',
          draggingId === project.id && 'opacity-40',
          dragOverId === project.id && 'ring-2 ring-magy-lime-primary border-magy-lime-primary'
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
              {group.length > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={isFirst}
                    onClick={(e) => {
                      e.stopPropagation();
                      moveProjectStep(project.id, -1);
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
                    disabled={isLast}
                    onClick={(e) => {
                      e.stopPropagation();
                      moveProjectStep(project.id, 1);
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
                  handleToggleArchive(project);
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

  // Detail view (owner side, member side, or both) lives in its own
  // component: header + tabs (overview, tasks, members, chat).
  if (selectedId && (projects.some((p) => p.id === selectedId) || sharedProjects.some((p) => p.id === selectedId))) {
    const detailProject = projects.find((p) => p.id === selectedId) ?? null;
    return (
      <div className="font-body">
        <ProjectDetail
          projectId={selectedId}
          onBack={() => setSelectedId(null)}
          onShare={() => {
            if (detailProject) setShareTarget(detailProject);
          }}
          onEdit={() => {
            if (detailProject) {
              setEditing(detailProject);
              setModalOpen(true);
            }
          }}
        />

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

      {/* Shared with me: team projects without a local copy on this device. */}
      {(() => {
        const remote = sharedProjects.filter(
          (p) => !projects.some((local) => local.id === p.id)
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
                        <p className="text-xs text-magy-muted">
                          {t('team.membersCount', { n: shared.members.length })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-magy-muted">
                      <UsersIcon className="size-3" />
                      {shared.members
                        .slice(0, 10)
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
