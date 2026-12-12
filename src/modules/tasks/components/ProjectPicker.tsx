import React, { useMemo, useState } from 'react';
import { CheckIcon, ChevronDownIcon, XIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { Project } from '@/modules/projects/types';

// #region Types

interface ProjectPickerProps {
  projects: Project[];
  selectedIds: string[];
  onToggle: (projectId: string) => void;
  trigger?: React.ReactElement;
}

// #endregion

// #region Component

export const ProjectPicker: React.FC<ProjectPickerProps> = ({ projects, selectedIds, onToggle, trigger }) => {
  const t = useT();
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? projects.filter((project) => project.name.toLowerCase().includes(needle)) : projects;
  }, [projects, query]);
  const selected = projects.filter((project) => selectedIds.includes(project.id));

  if (projects.length === 0) {
    if (trigger) return null;
    return (
      <p className="rounded-md bg-magy-surface-2 p-2 text-xs text-magy-muted">{t('create.noProject')}</p>
    );
  }

  const popover = (
    <Popover onOpenChange={(open) => !open && setQuery('')}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <Button
            type="button"
            variant="outline"
            className="w-full justify-between border-magy-border bg-magy-surface-2 font-normal text-magy-text hover:bg-magy-surface-hover"
          >
            <span className={cn(selected.length === 0 && 'text-magy-muted')}>
              {selected.length === 0
                ? t('create.projectsPick')
                : t('create.projectsSelected', { n: selected.length })}
            </span>
            <ChevronDownIcon className="text-magy-muted" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 p-2">
        <Input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('create.projectsSearch')}
          className="border-magy-border bg-magy-surface-2 text-sm text-magy-text"
        />
        <ul className="max-h-60 overflow-y-auto">
          {matches.length === 0 && (
            <li className="px-2 py-3 text-center text-xs text-magy-muted">{t('create.projectsNoMatch')}</li>
          )}
          {matches.map((project) => {
            const isSelected = selectedIds.includes(project.id);
            return (
              <li key={project.id}>
                <button
                  type="button"
                  onClick={() => onToggle(project.id)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-magy-surface-hover',
                    isSelected ? 'text-magy-text' : 'text-magy-muted'
                  )}
                >
                  <span className="shrink-0">{project.emoji}</span>
                  <span className="min-w-0 flex-1 truncate">{project.name}</span>
                  {isSelected && <CheckIcon className="size-4 shrink-0 text-magy-lime-text" />}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );

  if (trigger) return popover;

  return (
    <div className="flex flex-col gap-2">
      {popover}

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((project) => (
            <span
              key={project.id}
              className="inline-flex h-6 max-w-full items-center gap-1 rounded-full border border-magy-border bg-magy-surface-2 pl-2.5 pr-1 text-xs text-magy-text"
            >
              <span className="truncate">
                {project.emoji} {project.name}
              </span>
              <button
                type="button"
                onClick={() => onToggle(project.id)}
                aria-label={t('create.projectRemove', { name: project.name })}
                className="flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-magy-muted hover:bg-magy-surface-hover hover:text-magy-text"
              >
                <XIcon className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

// #endregion
