import { useT } from '@/i18n/useI18nStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useModuleStore } from '@/store/useModulesStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { useDashboardStore } from '../store/useDashboardStore';
import { useDashboardOptions } from '../useDashboardOptions';

export const DashboardProjectsCard: React.FC = () => {
  const t = useT();
  const projects = useProjectStore((state) => state.projects);
  const projectsEnabled = useModuleStore((state) => state.modules.projects);
  const { shownProjectIds, toggleShownProject } = useDashboardStore();
  const { listRows } = useDashboardOptions();
  const active = projects.filter((project) => !project.isArchived);
  if (!projectsEnabled || active.length === 0) return null;
  const hasPicked = active.some((project) => shownProjectIds.includes(project.id));

  return (
    <Card className="bg-magy-surface border border-magy-border text-magy-text">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text">{t('dashboard.widget.projects')}</CardTitle>
        <p className="text-xs text-magy-muted">
          {hasPicked ? t('dashboard.settings.projectsPicked') : t('dashboard.settings.projectsAuto', { n: listRows })}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {active.map((project) => (
          <label
            key={project.id}
            className="flex items-center gap-2 rounded-md bg-magy-surface-2 px-3 py-1.5 text-sm cursor-pointer"
          >
            <Checkbox
              checked={shownProjectIds.includes(project.id)}
              onCheckedChange={() => toggleShownProject(project.id)}
              className="shrink-0"
            />
            <span>{project.emoji}</span>
            <span className="truncate">{project.name}</span>
          </label>
        ))}
      </CardContent>
    </Card>
  );
};
