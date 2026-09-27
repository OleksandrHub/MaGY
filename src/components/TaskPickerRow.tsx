import { useT } from '@/i18n/useI18nStore';
import { formatShortDateString } from '@/modules/tasks/dateUtils';
import { PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { CheckIcon, RepeatIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DUE_KIND_CLASS, DUE_KIND_LABEL_KEY, TaskDueKind } from '@/types/taskPicker';
import type { BindableTask } from '@/types/taskPicker';

interface TaskPickerRowProps {
  entry: BindableTask;
  selected: boolean;
  onSelect: (id: string) => void;
}

// #region Component

export const TaskPickerRow: React.FC<TaskPickerRowProps> = ({ entry, selected, onSelect }) => {
  const t = useT();
  const { task, dueKind, occurrenceCount, projectName, projectEmoji, projectColor } = entry;
  const accent = projectColor ? PROJECT_COLOR_HEX[projectColor] : undefined;

  const dueLabel =
    dueKind === TaskDueKind.Today || dueKind === TaskDueKind.Unscheduled
      ? t(DUE_KIND_LABEL_KEY[dueKind])
      : task.dueDate
        ? formatShortDateString(task.dueDate)
        : t(DUE_KIND_LABEL_KEY[dueKind]);

  return (
    <button
      type="button"
      onClick={() => onSelect(task.id)}
      aria-pressed={selected}
      style={accent ? { borderLeftColor: accent } : undefined}
      className={cn(
        'w-full text-left rounded-md border border-l-4 px-3 py-2 cursor-pointer transition-colors',
        selected
          ? 'border-magy-lime-primary bg-magy-surface-2'
          : 'border-magy-border hover:bg-magy-surface-hover',
        !accent && 'border-l-magy-border'
      )}
    >
      <div className="flex items-center gap-2">
        <span className="flex-1 min-w-0 truncate text-sm text-magy-text">{task.title}</span>
        {selected && <CheckIcon className="size-4 shrink-0 text-magy-lime-primary" />}
      </div>

      <div className="mt-1 flex items-center gap-2 flex-wrap text-[11px]">
        <span className={DUE_KIND_CLASS[dueKind]}>
          {dueKind === TaskDueKind.Overdue && '⚠ '}
          {dueLabel}
        </span>
        {projectName && (
          <span className="text-magy-muted truncate max-w-[140px]">
            {projectEmoji} {projectName}
          </span>
        )}
        {occurrenceCount > 1 && (
          <span className="inline-flex items-center gap-1 text-magy-muted">
            <RepeatIcon className="size-3" />
            {t('taskPicker.series', { count: occurrenceCount })}
          </span>
        )}
        {task.estimatedMinutes ? (
          <span className="text-magy-muted">{t('task.estimatedMinutes', { n: task.estimatedMinutes })}</span>
        ) : null}
      </div>
    </button>
  );
};

// #endregion
