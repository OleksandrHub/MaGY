import { SlidersHorizontalIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { FilterDropdown } from '@/components/FilterDropdown';
import { cn } from '@/lib/utils';
import type { Project } from '@/modules/projects/types';
import { ALL_PROJECTS, SECONDARY_TASK_FILTERS, TASK_SORTS, TaskFilter } from '../types';
import type { TaskSort } from '../types';

interface TaskFilterMenuProps {
  filter: TaskFilter;
  sort: TaskSort;
  projectFilter: string;
  projects: Project[];
  activeCount: number;
  onFilterChange: (filter: TaskFilter) => void;
  onSortChange: (sort: TaskSort) => void;
  onProjectChange: (projectId: string) => void;
}

const ROW_CLASS = 'flex items-center justify-between gap-3';
const LABEL_CLASS = 'text-xs text-magy-muted shrink-0';
const DROPDOWN_CLASS = 'w-48 justify-between';

export const TaskFilterMenu: React.FC<TaskFilterMenuProps> = ({
  filter,
  sort,
  projectFilter,
  projects,
  activeCount,
  onFilterChange,
  onSortChange,
  onProjectChange,
}) => {
  const t = useT();
  const projectLabel = (project: Project) => `${project.emoji} ${project.name}`;
  const selectedProject = projects.find((project) => project.id === projectFilter);

  const toggleFilter = (value: TaskFilter) => onFilterChange(filter === value ? TaskFilter.All : value);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="text-magy-muted hover:text-magy-lime-text">
          <SlidersHorizontalIcon className="size-4" />
          <span className="max-sm:sr-only">{t('tasks.filterMenu.title')}</span>
          {activeCount > 0 && <span className="text-magy-lime-text">· {activeCount}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 bg-magy-surface border border-magy-border text-magy-text flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <span className={LABEL_CLASS}>{t('tasks.filterMenu.show')}</span>
          <div className="flex flex-wrap gap-1.5">
            {SECONDARY_TASK_FILTERS.map(({ value, labelKey }) => (
              <Button
                key={value}
                variant="outline"
                size="sm"
                aria-pressed={filter === value}
                onClick={() => toggleFilter(value)}
                className={cn('h-7 rounded-full font-normal', filter === value && 'border-magy-lime-primary text-magy-lime-text')}
              >
                {t(labelKey)}
              </Button>
            ))}
          </div>
        </div>
        <div className={ROW_CLASS}>
          <span className={LABEL_CLASS}>{t('tasks.sort.label')}</span>
          <FilterDropdown
            triggerLabel={t(TASK_SORTS.find((option) => option.value === sort)?.labelKey ?? 'tasks.sort.created')}
            options={TASK_SORTS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
            value={sort}
            onChange={onSortChange}
            triggerClassName={DROPDOWN_CLASS}
          />
        </div>
        {projects.length > 0 && (
          <div className={ROW_CLASS}>
            <span className={LABEL_CLASS}>{t('tasks.filter.project')}</span>
            <FilterDropdown
              triggerLabel={selectedProject ? projectLabel(selectedProject) : t('tasks.filter.projectAll')}
              options={[
                { value: ALL_PROJECTS, label: t('tasks.filter.projectAll') },
                ...projects.map((project) => ({ value: project.id, label: projectLabel(project) })),
              ]}
              value={projectFilter}
              onChange={onProjectChange}
              triggerClassName={DROPDOWN_CLASS}
              contentClassName="w-56 max-h-64 overflow-y-auto"
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
