import { useT } from '@/i18n/useI18nStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { ProjectPicker } from '../ProjectPicker';

interface ProjectFieldProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export const ProjectField: React.FC<ProjectFieldProps> = ({ selectedIds, onChange }) => {
  const t = useT();
  const projects = useProjectStore((state) => state.projects);

  return (
    <div>
      <label className="text-xs text-magy-muted mb-1 block">{t('create.projectLabel')}</label>
      <ProjectPicker
        projects={projects.filter((project) => !project.isArchived)}
        selectedIds={selectedIds}
        onToggle={(id) =>
          onChange(selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id])
        }
      />
    </div>
  );
};
