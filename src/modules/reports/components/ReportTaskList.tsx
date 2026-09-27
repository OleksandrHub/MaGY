import { useT } from '@/i18n/useI18nStore';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/hooks/usePagination';
import { AlertCircleIcon, CheckCircle2Icon, CircleIcon } from 'lucide-react';
import { REPORT_PAGE_SIZE, ReportColumn, ReportLayout, ReportTaskState } from '../types';
import type { ReportTaskListProps, ReportTaskRow } from '../types';
import { columnLabel, isOn, taskCell, taskColumns } from '../format';

// #region Internal helpers

const StateIcon: React.FC<{ state: ReportTaskRow['state'] }> = ({ state }) => {
  if (state === ReportTaskState.Completed) return <CheckCircle2Icon className="size-4 text-magy-lime-text shrink-0" />;
  if (state === ReportTaskState.Overdue) return <AlertCircleIcon className="size-4 text-magy-error-text shrink-0" />;
  return <CircleIcon className="size-4 text-magy-muted shrink-0" />;
};

const SubtaskList: React.FC<{ row: ReportTaskRow }> = ({ row }) => (
  <ul className="flex flex-col gap-0.5">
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
);

// #endregion

// #region Component

export const ReportTaskList: React.FC<ReportTaskListProps> = ({ title, rows, options }) => {
  const t = useT();
  const pages = usePagination(rows, REPORT_PAGE_SIZE);
  if (rows.length === 0) return null;

  const columns = taskColumns(options);
  const withStatus = isOn(options, ReportColumn.TaskStatus);
  const withSubtasks = isOn(options, ReportColumn.TaskSubtasks);

  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-xs font-bold text-magy-muted uppercase tracking-wide">
        {title} · {rows.length}
      </h4>

      {options.layout === ReportLayout.Table ? (
        <div className="overflow-x-auto rounded-lg border border-magy-border">
          <table className="w-full text-xs">
            <thead className="bg-magy-surface-2 text-magy-muted">
              <tr>
                <th className="text-left font-bold px-3 py-2">{t('reports.field.task')}</th>
                {columns.map((field) => (
                  <th key={field} className="text-left font-bold px-3 py-2 whitespace-nowrap">
                    {columnLabel(field, t)}
                  </th>
                ))}
                {withSubtasks && (
                  <th className="text-left font-bold px-3 py-2">{columnLabel(ReportColumn.TaskSubtasks, t)}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {pages.items.map((row) => (
                <tr key={row.id} className="border-t border-magy-border align-top">
                  <td className="px-3 py-2 text-magy-text min-w-40">{row.title}</td>
                  {columns.map((field) => (
                    <td key={field} className="px-3 py-2 text-magy-muted whitespace-nowrap">
                      {taskCell(row, field, t)}
                    </td>
                  ))}
                  {withSubtasks && (
                    <td className="px-3 py-2 min-w-40">
                      <SubtaskList row={row} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {pages.items.map((row) => {
            const meta = columns
              .filter((field) => field !== ReportColumn.TaskStatus)
              .map((field) => taskCell(row, field, t))
              .filter(Boolean);
            return (
              <li key={row.id} className="rounded-lg border border-magy-border bg-magy-surface-2 px-3 py-2 min-w-0">
                <div className="flex items-start gap-2 min-w-0">
                  {withStatus && <StateIcon state={row.state} />}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-magy-text truncate">{row.title}</p>
                    {meta.length > 0 && <p className="text-[11px] text-magy-muted truncate">{meta.join(' · ')}</p>}
                    {withSubtasks && row.subtasks.length > 0 && (
                      <div className="mt-1.5">
                        <SubtaskList row={row} />
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pages.hasPages && <Pagination {...pages.props} />}
    </div>
  );
};

// #endregion
