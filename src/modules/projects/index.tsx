import React, { useState } from 'react';
import type { Project } from './types';
import { PROJECT_COLOR_HEX, useProjectStore } from './store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { formatShortDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProjectModal } from './components/ProjectModal';
import { ShareDialog } from './components/ShareDialog';
import { TaskCard } from '@/modules/tasks/components/TaskCard';
import { PencilIcon, Trash2Icon, ArchiveIcon, ArchiveRestoreIcon, PlusIcon, ArrowLeftIcon, EyeIcon, Share2Icon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { projectProgress } from '@/lib/progress';

export const ProjectsModule: React.FC = () => {
  const t = useT();
  const projects = useProjectStore((state) => state.projects);
  const toggleArchive = useProjectStore((state) => state.toggleArchive);
  const deleteProject = useProjectStore((state) => state.deleteProject);
  const tasks = useTaskStore((state) => state.tasks);
  const guidedMode = useSettingsStore((state) => state.guidedMode);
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

  const renderCard = (project: Project) => {
    const projectTasks = tasks.filter((task) => task.projectId === project.id);
    const progress = projectProgress(projectTasks);
    const isOverdue = project.deadline ? project.deadline < todayDateString() : false;
    const hex = PROJECT_COLOR_HEX[project.color];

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
  if (selected) {
    /** Sort by due date (undated last), completed tasks at the bottom. */
    const projectTasks = tasks
      .filter((task) => task.projectId === selected.id)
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

      {active.length === 0 && archived.length === 0 ? (
        <p className="text-magy-muted">{t('projects.noProjects')}</p>
      ) : (
        <Masonry>
          {active.map(renderCard)}
          {archived.map(renderCard)}
        </Masonry>
      )}

      <ProjectModal open={modalOpen} onOpenChange={setModalOpen} project={editing} />
      <ShareDialog
        open={shareTarget !== undefined}
        onOpenChange={(open) => {
          if (!open) setShareTarget(undefined);
        }}
        entityId={shareTarget?.id ?? ''}
        entityName={shareTarget?.name ?? ''}
      />
    </div>
  );
};
