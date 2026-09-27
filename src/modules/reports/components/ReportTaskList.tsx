import { useT } from '@/i18n/useI18nStore';
import { formatDuration } from '@/utils/duration';
import { formatDateString } from '@/modules/tasks/dateUtils';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/hooks/usePagination';
import { AlertCircleIcon, CheckCircle2Icon, CircleIcon } from 'lucide-react';
import { REPORT_PAGE_SIZE, ReportTaskState } from '../types';
import type { ReportTaskListProps, ReportTaskRow } from '../types';

// #region Internal helpers

const StateIcon: React.FC<{ state: ReportTaskRow['state'] }> = ({ state }) => {
  if (state === ReportTaskState.Completed) return <CheckCircle2Icon className="size-4 text-magy-lime-text shrink-0" />;
  if (state === ReportTaskState.Overdue) return <AlertCircleIcon className="size-4 text-magy-error-text shrink-0" />;
  return <CircleIcon className="size-4 text-magy-muted shrink-0" />;
};

// #endregion

// #region Component

export const ReportTaskList: React.FC<ReportTaskListProps> = ({ title, rows }) => {
  const t = useT();
  const pages = usePagination(rows, REPORT_PAGE_SIZE);
  if (rows.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-xs font-bold text-magy-muted uppercase tracking-wide">
        {title} · {rows.length}
      </h4>
      <ul className="flex flex-col gap-1.5">
        {pages.items.map((row) => {
          const date = row.state === ReportTaskState.Completed ? row.completedAt : row.dueDate;
          const meta = [
            row.projectNames.join(', '),
            date ? formatDateString(date) : '',
            row.subtasks.length > 0 ? t('reports.tasks.steps', { done: row.subtasksDone, total: row.subtasks.length }) : '',
            row.loggedMinutes > 0 ? formatDuration(row.loggedMinutes) : '',
          ].filter(Boolean);

          return (
            <li key={row.id} className="rounded-lg border border-magy-border bg-magy-surface-2 px-3 py-2 min-w-0">
              <div className="flex items-start gap-2 min-w-0">
                <StateIcon state={row.state} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-magy-text truncate">{row.title}</p>
                  {meta.length > 0 && <p className="text-[11px] text-magy-muted truncate">{meta.join(' · ')}</p>}
                  {row.subtasks.length > 0 && (
                    <ul className="mt-1.5 flex flex-col gap-0.5">
                      {row.subtasks.map((subtask) => (
                        <li key={subtask.id} className="flex items-center gap-1.5 text-xs min-w-0">
                          {subtask.isCompleted ? (
                            <CheckCircle2Icon className="size-3 text-magy-lime-text shrink-0" />
                          ) : (
                            <CircleIcon className="size-3 text-magy-muted shrink-0" />
                          )}
                          <span className={`truncate ${subtask.isCompleted ? 'text-magy-muted line-through' : 'text-magy-text'}`}>
                            {subtask.title}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {pages.hasPages && <Pagination {...pages.props} />}
    </div>
  );
};

// #endregion
