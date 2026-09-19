import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { SearchIcon, XIcon } from 'lucide-react';
import { emptyFilter, isFilterActive } from '../utils';
import { ALL_FILTER, NOTE_COLOR_OPTIONS, NOTE_SORTS, NOTE_SORT_LABEL_KEY, SELECT_CLASS } from '../types';
import type { NoteFiltersProps } from '../types';

// #region Component

export const NoteFilters: React.FC<NoteFiltersProps> = ({
  filter,
  sort,
  projects,
  onFilterChange,
  onSortChange,
  resultCount,
  totalCount,
}) => {
  const t = useT();
  const active = isFilterActive(filter);

  return (
    <div className="flex flex-col gap-2 mb-4">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-magy-muted pointer-events-none" />
          <Input
            type="search"
            value={filter.query}
            onChange={(event) => onFilterChange({ ...filter, query: event.target.value })}
            placeholder={t('notes.searchPlaceholder')}
            aria-label={t('notes.searchPlaceholder')}
            className="pl-8 bg-magy-surface border-magy-border text-magy-text"
          />
        </div>

        {projects.length > 0 && (
          <select
            value={filter.projectId}
            onChange={(event) => onFilterChange({ ...filter, projectId: event.target.value })}
            aria-label={t('tasks.filter.project')}
            className={SELECT_CLASS}
          >
            <option value={ALL_FILTER}>{t('tasks.filter.projectAll')}</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.emoji} {project.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={filter.color}
          onChange={(event) => onFilterChange({ ...filter, color: event.target.value })}
          aria-label={t('notes.colorLabel')}
          className={SELECT_CLASS}
        >
          <option value={ALL_FILTER}>{t('notes.color.all')}</option>
          {NOTE_COLOR_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.labelKey)}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(event) => onSortChange(event.target.value as typeof sort)}
          aria-label={t('notes.sort.label')}
          className={SELECT_CLASS}
        >
          {NOTE_SORTS.map((option) => (
            <option key={option} value={option}>
              {t(NOTE_SORT_LABEL_KEY[option])}
            </option>
          ))}
        </select>

        {active && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onFilterChange(emptyFilter())}
            className="text-magy-muted hover:text-magy-text"
          >
            <XIcon className="size-4" />
            {t('notes.clearFilters')}
          </Button>
        )}
      </div>

      {active && (
        <p className="text-xs text-magy-muted">
          {t('notes.foundCount', { count: resultCount, total: totalCount })}
        </p>
      )}
    </div>
  );
};

// #endregion
