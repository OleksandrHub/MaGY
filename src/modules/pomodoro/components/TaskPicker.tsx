import { useMemo, useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { matchesQueryFields } from '@/utils/search';
import { SearchIcon, XIcon } from 'lucide-react';
import { TaskPickerRow } from './TaskPickerRow';
import type { TaskPickerProps } from '../types';

// #region Component

export const TaskPicker: React.FC<TaskPickerProps> = ({
  tasks,
  selectedId,
  onSelect,
  running,
}) => {
  const t = useT();
  const [query, setQuery] = useState('');

  const visible = useMemo(
    () =>
      tasks.filter((entry) =>
        matchesQueryFields(entry, query, (item) => [item.task.title, item.projectName])
      ),
    [tasks, query]
  );

  const selected = tasks.find((entry) => entry.task.id === selectedId);

  if (tasks.length === 0) {
    return <p className="text-sm text-magy-muted">{t('pomodoro.task.none')}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {selected ? (
        <div className="flex items-center gap-2 rounded-md border border-magy-lime-primary/50 bg-magy-surface-2 px-3 py-2">
          <span className="flex-1 min-w-0 truncate text-sm text-magy-text">
            {selected.task.title}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onSelect('')}
            aria-label={t('pomodoro.task.clear')}
            title={t('pomodoro.task.clear')}
            className="shrink-0 text-magy-muted hover:text-magy-text"
          >
            <XIcon className="size-4" />
          </Button>
        </div>
      ) : (
        <p className="text-xs text-magy-muted">{t('pomodoro.task.pickHint')}</p>
      )}

      {running && selected && (
        <p className="text-[11px] text-magy-muted">{t('pomodoro.task.lockedHint')}</p>
      )}

      <div className="relative">
        <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-magy-muted pointer-events-none" />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('pomodoro.task.searchPlaceholder')}
          aria-label={t('pomodoro.task.searchPlaceholder')}
          className="pl-8 bg-magy-surface-2 border-magy-border text-magy-text"
        />
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-magy-muted">{t('pomodoro.task.noMatch')}</p>
      ) : (
        <div className="flex flex-col gap-1.5 max-h-72 overflow-y-auto pr-1">
          {visible.map((entry) => (
            <TaskPickerRow
              key={entry.task.id}
              entry={entry}
              selected={entry.task.id === selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// #endregion
