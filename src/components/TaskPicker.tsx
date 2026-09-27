import { useMemo, useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/hooks/usePagination';
import { matchesQueryFields } from '@/utils/search';
import { SearchIcon, XIcon } from 'lucide-react';
import { TaskPickerRow } from './TaskPickerRow';
import { PICKER_PAGE_SIZE } from '@/types/taskPicker';
import type { BindableTask } from '@/types/taskPicker';

interface TaskPickerProps {
  tasks: BindableTask[];
  selectedId: string;
  onSelect: (id: string) => void;
  hint: string;
  emptyText: string;
  clearLabel: string;
  note?: string;
}

// #region Component

export const TaskPicker: React.FC<TaskPickerProps> = ({
  tasks,
  selectedId,
  onSelect,
  hint,
  emptyText,
  clearLabel,
  note,
}) => {
  const t = useT();
  const [query, setQuery] = useState('');

  const matches = useMemo(
    () =>
      tasks.filter((entry) =>
        matchesQueryFields(entry, query, (item) => [item.task.title, item.projectName])
      ),
    [tasks, query]
  );
  const pages = usePagination(matches, PICKER_PAGE_SIZE);

  const selected = tasks.find((entry) => entry.task.id === selectedId);

  if (tasks.length === 0) {
    return <p className="text-sm text-magy-muted">{emptyText}</p>;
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
            aria-label={clearLabel}
            title={clearLabel}
            className="shrink-0 text-magy-muted hover:text-magy-text"
          >
            <XIcon className="size-4" />
          </Button>
        </div>
      ) : (
        <p className="text-xs text-magy-muted">{hint}</p>
      )}

      {note && selected && <p className="text-[11px] text-magy-muted">{note}</p>}

      <div className="relative">
        <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-magy-muted pointer-events-none" />
        <Input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            pages.resetPage();
          }}
          placeholder={t('taskPicker.searchPlaceholder')}
          aria-label={t('taskPicker.searchPlaceholder')}
          className="pl-8 bg-magy-surface-2 border-magy-border text-magy-text"
        />
      </div>

      {matches.length === 0 ? (
        <p className="text-sm text-magy-muted">{t('taskPicker.noMatch')}</p>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            {pages.items.map((entry) => (
              <TaskPickerRow
                key={entry.task.id}
                entry={entry}
                selected={entry.task.id === selectedId}
                onSelect={onSelect}
              />
            ))}
          </div>
          {pages.hasPages && <Pagination {...pages.props} />}
        </>
      )}
    </div>
  );
};

// #endregion
