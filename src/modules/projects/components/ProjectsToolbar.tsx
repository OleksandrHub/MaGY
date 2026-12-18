import { SearchIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ProjectFilter } from '../types';

interface ProjectsToolbarProps {
  query: string;
  onQueryChange: (query: string) => void;
  filter: ProjectFilter;
  onFilterChange: (filter: ProjectFilter) => void;
}

export const ProjectsToolbar: React.FC<ProjectsToolbarProps> = ({ query, onQueryChange, filter, onFilterChange }) => {
  const t = useT();
  const filterOptions = [
    { value: ProjectFilter.All, label: t('projects.filter.all') },
    { value: ProjectFilter.Overdue, label: t('projects.filter.overdue') },
    { value: ProjectFilter.WithDeadline, label: t('projects.filter.deadline') },
  ];

  return (
    <div className="flex items-center gap-3 flex-wrap mb-6">
      <div className="relative flex-1 min-w-[200px] max-w-md">
        <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-magy-muted pointer-events-none" />
        <Input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t('projects.searchPlaceholder')}
          aria-label={t('projects.searchPlaceholder')}
          className="pl-8 bg-magy-surface border-magy-border text-magy-text"
        />
      </div>
      <SegmentedControl
        label={t('projects.filter.label')}
        options={filterOptions}
        value={filter}
        onChange={onFilterChange}
      />
    </div>
  );
};
