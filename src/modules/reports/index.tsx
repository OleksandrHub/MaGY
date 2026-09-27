import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useT } from '@/i18n/useI18nStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useGoalStore } from '@/modules/goals/store/useGoalStore';
import { useBudgetStore } from '@/modules/budget/store/useBudgetStore';
import { useModuleStore } from '@/store/useModulesStore';
import { Button } from '@/components/ui/button';
import { downloadTextFile } from '@/utils/download';
import { EMPTY_DATE_RANGE } from '@/utils/dateRange';
import { CopyIcon, DownloadIcon, FileTextIcon } from 'lucide-react';
import { ReportControls } from './components/ReportControls';
import { ReportSummary } from './components/ReportSummary';
import { ReportTasksSection } from './components/ReportTasksSection';
import { ReportGoalsSection } from './components/ReportGoalsSection';
import { ReportBudgetSection } from './components/ReportBudgetSection';
import { buildReport, hasReportContent, rangeLabel, reportFileName, reportToMarkdown } from './utils';
import { REPORT_FILE_PREFIX, ReportPeriod, ReportScope, SCOPES_WITH_TARGET } from './types';
import type { ReportSelection, ReportTargetOption } from './types';

// #region Constants

const INITIAL_SELECTION: ReportSelection = {
  scope: ReportScope.All,
  targetId: '',
  period: ReportPeriod.ThisMonth,
  custom: EMPTY_DATE_RANGE,
};

// #endregion

// #region Component

export const ReportsModule: React.FC = () => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const projects = useProjectStore((state) => state.projects);
  const goals = useGoalStore((state) => state.goals);
  const transactions = useBudgetStore((state) => state.transactions);
  const wallets = useBudgetStore((state) => state.wallets);
  const rates = useBudgetStore((state) => state.rates);
  const modules = useModuleStore((state) => state.modules);

  const [selection, setSelection] = useState<ReportSelection>(INITIAL_SELECTION);

  const scopes = useMemo(
    () =>
      [
        ReportScope.All,
        modules.projects && ReportScope.Project,
        modules.goals && ReportScope.Goal,
        ReportScope.Task,
        modules.budget && ReportScope.Budget,
      ].filter((scope): scope is ReportScope => !!scope),
    [modules.projects, modules.goals, modules.budget]
  );

  const targets = useMemo<ReportTargetOption[]>(() => {
    if (selection.scope === ReportScope.Project) {
      return projects
        .filter((project) => !project.isArchived)
        .map((project) => ({ id: project.id, label: `${project.emoji} ${project.name}` }));
    }
    if (selection.scope === ReportScope.Goal) {
      return goals.map((goal) => ({ id: goal.id, label: goal.title }));
    }
    if (selection.scope === ReportScope.Task) {
      const seenSeries = new Set<string>();
      return tasks
        .filter((task) => {
          if (task.isArchived) return false;
          if (!task.seriesId) return true;
          if (seenSeries.has(task.seriesId)) return false;
          seenSeries.add(task.seriesId);
          return true;
        })
        .map((task) => ({ id: task.id, label: task.title }))
        .sort((a, b) => a.label.localeCompare(b.label));
    }
    return [];
  }, [selection.scope, projects, goals, tasks]);

  const needsTarget = SCOPES_WITH_TARGET.includes(selection.scope);
  const subject = targets.find((option) => option.id === selection.targetId)?.label ?? '';

  const report = useMemo(() => {
    if (needsTarget && !subject) return null;
    return buildReport(selection, {
      tasks,
      projects,
      goals,
      transactions,
      wallets,
      rates,
      includeGoals: modules.goals,
      includeBudget: modules.budget,
      noProjectLabel: t('reports.time.noProject'),
    }, subject);
  }, [needsTarget, subject, selection, tasks, projects, goals, transactions, wallets, rates, modules.goals, modules.budget, t]);

  const handleDownload = () => {
    if (!report) return;
    downloadTextFile(
      `${REPORT_FILE_PREFIX}-${reportFileName(report.range)}.md`,
      reportToMarkdown(report, t),
      'text/markdown;charset=utf-8'
    );
  };

  const handleCopy = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(reportToMarkdown(report, t));
      toast.success(t('reports.copied'));
    } catch {
      toast.error(t('reports.copyFailed'));
    }
  };

  return (
    <div className="font-body flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-heading text-magy-lime-text">{t('reports.title')}</h2>
          <p className="text-xs text-magy-muted mt-1">
            {report ? rangeLabel(report.range) : t('reports.subtitle')}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!report}
            onClick={() => void handleCopy()}
            className="bg-magy-surface border-magy-border text-magy-text"
          >
            <CopyIcon className="size-3.5" />
            {t('reports.copy')}
          </Button>
          <Button
            size="sm"
            disabled={!report}
            onClick={handleDownload}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            <DownloadIcon className="size-3.5" />
            {t('reports.download')}
          </Button>
        </div>
      </div>

      <ReportControls selection={selection} targets={targets} scopes={scopes} onChange={setSelection} />

      {!report ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <FileTextIcon className="size-10 text-magy-violet-primary" />
          <p className="text-magy-muted">{t('reports.pickTarget')}</p>
        </div>
      ) : (
        <>
          <ReportSummary report={report} />
          {!hasReportContent(report) && (
            <p className="text-sm text-magy-muted">{t('reports.empty')}</p>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {report.tasks && <ReportTasksSection tasks={report.tasks} />}
            {report.goals && <ReportGoalsSection goals={report.goals} />}
            {report.budget && <ReportBudgetSection budget={report.budget} />}
          </div>
        </>
      )}
    </div>
  );
};

// #endregion
