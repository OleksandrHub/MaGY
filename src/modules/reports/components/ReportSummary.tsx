import { useT } from '@/i18n/useI18nStore';
import { formatDuration } from '@/utils/duration';
import { moneyUAH } from '@/modules/budget/utils';
import type { ReportSummaryProps, ReportSummaryTile } from '../types';

// #region Component

export const ReportSummary: React.FC<ReportSummaryProps> = ({ report }) => {
  const t = useT();
  const { tasks, budget } = report;
  const tiles: ReportSummaryTile[] = [];

  if (tasks) {
    tiles.push(
      { key: 'completed', label: t('reports.summary.completed'), value: String(tasks.completed.length), tone: 'text-magy-lime-text' },
      { key: 'open', label: t('reports.summary.open'), value: String(tasks.open.length), tone: 'text-magy-teal-text' },
      { key: 'overdue', label: t('reports.summary.overdue'), value: String(tasks.overdue.length), tone: 'text-magy-error-text' },
      { key: 'subtasks', label: t('reports.summary.subtasks'), value: `${tasks.subtasksDone}/${tasks.subtasksTotal}`, tone: 'text-magy-violet-text' },
      { key: 'time', label: t('reports.summary.time'), value: formatDuration(tasks.loggedMinutes), tone: 'text-magy-text' }
    );
  }
  if (budget) {
    tiles.push({
      key: 'net',
      label: t('reports.budget.net'),
      value: moneyUAH(budget.income - budget.expenses),
      tone: budget.income >= budget.expenses ? 'text-magy-lime-text' : 'text-magy-error-text',
    });
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {tiles.map((tile) => (
        <div key={tile.key} className="rounded-lg border border-magy-border bg-magy-surface px-3 py-2 min-w-0">
          <p className="text-[11px] text-magy-muted truncate">{tile.label}</p>
          <p className={`text-lg font-heading truncate ${tile.tone}`}>{tile.value}</p>
        </div>
      ))}
    </div>
  );
};

// #endregion
