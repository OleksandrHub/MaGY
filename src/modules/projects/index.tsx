import React, { useState } from 'react';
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
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ProjectModal } from './components/ProjectModal';
import { ProjectCard } from './components/ProjectCard';
import { useDragReorder } from '@/hooks/useDragReorder';
import { ShareDialog } from './components/ShareDialog';
import { ProjectDetail } from './components/ProjectDetail';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { PlusIcon, UsersIcon } from 'lucide-react';
import { taskUnitCount } from '@/lib/progress';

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

  const { draggedId, dropTargetId, getItemProps } = useDragReorder({
    onMove: moveProject,
    canDrop: (sourceId, targetId) =>
      projects.find((p) => p.id === sourceId)?.isArchived === projects.find((p) => p.id === targetId)?.isArchived,
  });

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
    const shared = sharedProjects.find((p) => p.id === project.id);

    return (
      <ProjectCard
        key={project.id}
        project={project}
        projectTasks={projectTasksOf(tasks, project.id)}
        isShared={shared !== undefined}
        myRole={shared?.roles[authUser?.uid ?? '']}
        showShare={communityEnabled}
        showMoveButtons={group.length > 1}
        canMoveUp={groupIndex > 0}
        canMoveDown={groupIndex < group.length - 1}
        isDragging={draggedId === project.id}
        isDragOver={dropTargetId === project.id}
        dragProps={getItemProps(project.id)}
        onOpen={() => setSelectedId(project.id)}
        onEdit={() => {
          setEditing(project);
          setModalOpen(true);
        }}
        onToggleArchive={() => handleToggleArchive(project)}
        onShare={() => setShareTarget(project)}
        onDelete={() => handleDelete(project)}
        onMove={(direction) => moveProjectStep(project.id, direction)}
      />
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
