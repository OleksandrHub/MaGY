import React, { useMemo, useState } from 'react';
import { PlusIcon } from 'lucide-react';
import type { Task } from '@/modules/tasks/types';
import { useTaskStore } from '@/store/useTaskStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { useDragReorder } from '@/hooks/useDragReorder';
import { useCustomization } from '@/hooks/useCustomization';
import { isBoolean, isOneOf, isString } from '@/utils/uiState';
import { weekPlanFact } from '@/modules/analytics/weekPlanFact';
import { startOfWeekDateString } from '@/modules/tasks/dateUtils';
import { projectProgress, taskUnitCount } from '@/lib/progress';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { Button } from '@/components/ui/button';
import { ModuleSettingsButton } from '@/components/customization/ModuleSettingsButton';
import { useProjectStore } from './store/useProjectStore';
import { PROJECTS_CUSTOMIZATION } from './customization';
import { filterProjects, groupTasksByProject, isFilteringProjects, sortProjects, summarizeOpenWork } from './utils';
import { PROJECT_COLUMN_BREAKPOINTS, ProjectFilter, ProjectSortMode } from './types';
import type { Project, ProjectCardActions, ProjectCardDisplay, ProjectCardReorder, ProjectCardSharing } from './types';
import { ProjectCard } from './components/ProjectCard';
import { ProjectsToolbar } from './components/ProjectsToolbar';
import { ProjectModal } from './components/ProjectModal';
import { ShareDialog } from './components/ShareDialog';
import { ProjectDetail } from './components/ProjectDetail';
import { SharedWithMeSection } from './components/SharedWithMeSection';

const NO_TASKS: Task[] = [];

interface ProjectsModuleProps {
  onOpenSettings?: () => void;
}

export const ProjectsModule: React.FC<ProjectsModuleProps> = ({ onOpenSettings }) => {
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
  const { values: options } = useCustomization(PROJECTS_CUSTOMIZATION);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Project | undefined>(undefined);
  const [isTipDismissed, setIsTipDismissed] = usePersistedState<boolean>('projects.tipDismissed', false, isBoolean);
  const [selectedId, setSelectedId] = usePersistedState<string | null>('projects.selected', null, isString);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = usePersistedState<ProjectFilter>('projects.filter', ProjectFilter.All, isOneOf(ProjectFilter));
  const [shareTarget, setShareTarget] = useState<Project | undefined>(undefined);
  const { draggedId, dropTargetId, getItemProps } = useDragReorder({
    onMove: moveProject,
    canDrop: (sourceId, targetId) =>
      projects.find((p) => p.id === sourceId)?.isArchived === projects.find((p) => p.id === targetId)?.isArchived,
  });

  const tasksByProject = useMemo(() => groupTasksByProject(tasks), [tasks]);
  const weekByProject = useMemo(
    () =>
      new Map(
        weekPlanFact(tasks, projects, startOfWeekDateString()).projects.map((row) => [
          row.projectId,
          { actualMinutes: row.actualMinutes, targetMinutes: row.targetMinutes },
        ])
      ),
    [tasks, projects]
  );
  const openWorkByProject = useMemo(
    () => new Map(projects.map((project) => [project.id, summarizeOpenWork(tasksByProject.get(project.id) ?? NO_TASKS)])),
    [projects, tasksByProject]
  );
  const criteria = { query, filter };
  const isFiltering = isFilteringProjects(criteria);
  const tasksOf = (projectId: string) => tasksByProject.get(projectId) ?? NO_TASKS;
  const sortGroup = (group: Project[]) =>
    sortProjects(group, options.sortMode, (project) => projectProgress(tasksOf(project.id)));
  const visibleOf = (group: Project[]) =>
    sortGroup(filterProjects(group, criteria, (project) => openWorkByProject.get(project.id)));
  const activeProjects = visibleOf(projects.filter((project) => !project.isArchived));
  const archivedProjects = options.showArchived ? visibleOf(projects.filter((project) => project.isArchived)) : [];
  const visibleGroups = [activeProjects, archivedProjects];
  const hasVisibleProjects = activeProjects.length + archivedProjects.length > 0;
  const isManualOrder = options.sortMode === ProjectSortMode.Manual;
  const sharedWithMe = sharedProjects.filter((shared) => !projects.some((local) => local.id === shared.id));
  const isKnownProject = (id: string) => projects.some((p) => p.id === id) || sharedProjects.some((p) => p.id === id);
  const openProjectId = selectedId !== null && isKnownProject(selectedId) ? selectedId : null;
  const openProject = projects.find((project) => project.id === openProjectId);
  const cardDisplay: ProjectCardDisplay = {
    showDeadline: options.showDeadline,
    showProgress: options.showProgress,
    showTaskStats: options.showTaskStats,
    showWeeklyTarget: options.showWeeklyTarget,
    showOverdue: options.showOverdue,
    showNextTask: options.showNextTask,
  };

  const openEditor = (project?: Project) => {
    setEditing(project);
    setIsEditorOpen(true);
  };

  const handleDelete = (project: Project) => {
    if (!confirm(t('projects.deleteConfirm', { name: project.name }))) return false;
    deleteProject(project.id);
    return true;
  };

  const handleToggleArchive = (project: Project) => {
    const affectedTaskCount = taskUnitCount(tasksOf(project.id));
    const confirmKey = project.isArchived ? 'projects.unarchiveConfirm' : 'projects.archiveConfirm';
    if (affectedTaskCount === 0 || confirm(t(confirmKey, { name: project.name, n: affectedTaskCount }))) {
      toggleArchive(project.id);
    }
  };

  const sharingOf = (projectId: string): ProjectCardSharing | undefined => {
    const shared = sharedProjects.find((p) => p.id === projectId);
    return shared && { role: shared.roles[authUser?.uid ?? ''] };
  };

  const reorderOf = (project: Project, group: Project[]): ProjectCardReorder | undefined => {
    if (!isManualOrder || isFiltering || group.length < 2) return undefined;
    const position = group.indexOf(project);
    return {
      canMoveUp: position > 0,
      canMoveDown: position < group.length - 1,
      isDragging: draggedId === project.id,
      isDropTarget: dropTargetId === project.id,
      dragProps: getItemProps(project.id),
      onMove: (direction) => moveProjectStep(project.id, direction),
    };
  };

  const actionsOf = (project: Project): ProjectCardActions => ({
    onOpen: () => setSelectedId(project.id),
    onEdit: () => openEditor(project),
    onToggleArchive: () => handleToggleArchive(project),
    onDelete: () => handleDelete(project),
    onShare: communityEnabled ? () => setShareTarget(project) : undefined,
  });

  return (
    <div className="font-body">
      {openProjectId ? (
        <ProjectDetail
          projectId={openProjectId}
          onBack={() => setSelectedId(null)}
          onShare={() => openProject && setShareTarget(openProject)}
          onEdit={() => openProject && openEditor(openProject)}
          onDelete={() => {
            if (openProject && handleDelete(openProject)) setSelectedId(null);
          }}
        />
      ) : (
        <>
          <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
            <h2 className="text-2xl font-heading text-magy-lime-text">{t('projects.title')}</h2>
            <div className="flex items-center gap-2">
              <ModuleSettingsButton onClick={onOpenSettings} />
              <Button
                onClick={() => openEditor()}
                className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold"
              >
                <PlusIcon className="size-4" />
                {t('projects.newProject')}
              </Button>
            </div>
          </div>

          {guidedMode && !isTipDismissed && (
            <GuidedTip messageKey="projects.tip" onDismiss={() => setIsTipDismissed(true)} />
          )}

          <ProjectsToolbar query={query} onQueryChange={setQuery} filter={filter} onFilterChange={setFilter} />

          <SharedWithMeSection projects={sharedWithMe} onOpen={setSelectedId} />

          {hasVisibleProjects ? (
            <Masonry
              maxColumns={options.maxColumns}
              twoColBreakpoint={PROJECT_COLUMN_BREAKPOINTS.two}
              threeColBreakpoint={PROJECT_COLUMN_BREAKPOINTS.three}
              fourColBreakpoint={PROJECT_COLUMN_BREAKPOINTS.four}
            >
              {visibleGroups.flatMap((group) =>
                group.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    tasks={tasksOf(project.id)}
                    display={cardDisplay}
                    week={weekByProject.get(project.id)}
                    openWork={openWorkByProject.get(project.id) ?? { overdueCount: 0 }}
                    actions={actionsOf(project)}
                    sharing={sharingOf(project.id)}
                    reorder={reorderOf(project, group)}
                  />
                ))
              )}
            </Masonry>
          ) : (
            <p className="text-magy-muted">{t(isFiltering ? 'projects.noMatches' : 'projects.noProjects')}</p>
          )}
        </>
      )}

      {isEditorOpen && (
        <ProjectModal key={editing?.id ?? 'new'} open onOpenChange={setIsEditorOpen} project={editing} />
      )}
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
