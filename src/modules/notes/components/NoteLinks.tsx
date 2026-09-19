import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { NOTE_SELECT_CLASS, NOTE_SURFACE_MUTED_CLASS } from '../types';
import type { NoteLinksProps } from '../types';

// #region Component

export const NoteLinks: React.FC<NoteLinksProps> = ({
  projectId,
  taskId,
  onProjectChange,
  onTaskChange,
}) => {
  const t = useT();
  const allProjects = useProjectStore((state) => state.projects);
  const projects = allProjects.filter((project) => !project.isArchived);
  const tasks = useTaskStore((state) => state.tasks);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label className={`text-xs mb-1 block ${NOTE_SURFACE_MUTED_CLASS}`}>{t('create.projectLabel')}</label>
        <select
          value={projectId ?? ''}
          onChange={(event) => onProjectChange(event.target.value || undefined)}
          className={NOTE_SELECT_CLASS}
        >
          <option value="">{t('create.noProject')}</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.emoji} {project.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={`text-xs mb-1 block ${NOTE_SURFACE_MUTED_CLASS}`}>{t('notes.taskLabel')}</label>
        <select
          value={taskId ?? ''}
          onChange={(event) => onTaskChange(event.target.value || undefined)}
          className={NOTE_SELECT_CLASS}
        >
          <option value="">{t('notes.noTask')}</option>
          {tasks.map((task) => (
            <option key={task.id} value={task.id}>
              {task.title.slice(0, 40)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

// #endregion
