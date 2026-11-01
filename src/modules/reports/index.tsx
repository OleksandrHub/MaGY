import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useT } from '@/i18n/useI18nStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useGoalStore } from '@/modules/goals/store/useGoalStore';
import { useBudgetStore } from '@/modules/budget/store/useBudgetStore';
import { useTaxStore } from '@/modules/budget/store/useTaxStore';
import { useNoteStore } from '@/modules/notes/store/useNoteStore';
import { useModuleStore } from '@/store/useModulesStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { EMPTY_DATE_RANGE } from '@/utils/dateRange';
import { bindableTasks } from '@/utils/taskPicker';
import { BriefcaseIcon, ChevronDownIcon, CopyIcon, DownloadIcon, FileTextIcon, SlidersHorizontalIcon } from 'lucide-react';
import { ReportControls } from './components/ReportControls';
import { ReportSummary } from './components/ReportSummary';
import { ReportTasksSection } from './components/ReportTasksSection';
import { ReportWorkSection } from './components/ReportWorkSection';
import { ReportHabitsSection } from './components/ReportHabitsSection';
import { ReportGoalsSection } from './components/ReportGoalsSection';
import { ReportBudgetSection } from './components/ReportBudgetSection';
import { ReportTaxesSection } from './components/ReportTaxesSection';
import { ReportNotesSection } from './components/ReportNotesSection';
import { ReportOptionsPanel } from './components/ReportOptionsPanel';
import { ReportTableCard } from './components/ReportTableCard';
import { ReportPresets } from './components/ReportPresets';
import { useReportOptionsStore } from './store/useReportOptionsStore';
import { buildReport, hasReportContent, rangeLabel } from './utils';
import { reportTables, reportToMarkdown, showSection } from './format';
import { exportReport, exportWorkReport } from './export';
import {
  REPORT_FORMATS,
  REPORT_FORMAT_LABEL_KEY,
  ReportPeriod,
  REPORT_SECTION_LABEL_KEY,
  ReportLayout,
  ReportScope,
  ReportSection,
  SCOPES_WITH_TARGET,
} from './types';
import type { ReportOptions, ReportPreset, ReportPresetDef, ReportSelection, ReportTargetOption } from './types';
import { usePersistedState } from '@/hooks/usePersistedState';

// #region Constants

const INITIAL_SELECTION: ReportSelection = {
  scope: ReportScope.All,
  targetId: '',
  period: ReportPeriod.ThisMonth,
  custom: EMPTY_DATE_RANGE,
};

const isReportSelection = (value: unknown): boolean => {
  const selection = value as Partial<ReportSelection> | null;
  return (
    Object.values(ReportScope).includes(selection?.scope as ReportScope) &&
    Object.values(ReportPeriod).includes(selection?.period as ReportPeriod) &&
    typeof selection?.targetId === 'string' &&
    typeof selection.custom?.from === 'string' &&
    typeof selection.custom.to === 'string'
  );
};

// #endregion

// #region Component

export const ReportsModule: React.FC = () => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const projects = useProjectStore((state) => state.projects);
  const goals = useGoalStore((state) => state.goals);
  const notes = useNoteStore((state) => state.notes);
  const transactions = useBudgetStore((state) => state.transactions);
  const wallets = useBudgetStore((state) => state.wallets);
  const rates = useBudgetStore((state) => state.rates);
  const taxEntries = useTaxStore((state) => state.entries);
  const modules = useModuleStore((state) => state.modules);
  const userName = useSettingsStore((state) => state.userName);

  const [selection, setSelection] = usePersistedState<ReportSelection>('reports.selection', INITIAL_SELECTION, isReportSelection);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [activePreset, setActivePreset] = usePersistedState<ReportPreset | null>('reports.preset', null);
  const sections = useReportOptionsStore((state) => state.sections);
  const columns = useReportOptionsStore((state) => state.columns);
  const layout = useReportOptionsStore((state) => state.layout);
  const toggleSection = useReportOptionsStore((state) => state.toggleSection);
  const setSections = useReportOptionsStore((state) => state.setSections);
  const toggleColumn = useReportOptionsStore((state) => state.toggleColumn);
  const setLayout = useReportOptionsStore((state) => state.setLayout);
  const resetOptions = useReportOptionsStore((state) => state.resetOptions);
  const options = useMemo<ReportOptions>(() => ({ sections, columns, layout }), [sections, columns, layout]);

  const applyPreset = (preset: ReportPresetDef) => {
    setSelection({ ...INITIAL_SELECTION, scope: preset.scope, period: preset.period });
    setSections(preset.sections);
    setActivePreset(preset.key);
  };

  // Any manual tweak means the report no longer matches a preset.
  const customize = <A extends unknown[]>(action: (...args: A) => void) => (...args: A) => {
    setActivePreset(null);
    action(...args);
  };

  const scopes = useMemo(() => {
    const list: ReportScope[] = [ReportScope.All];
    if (modules.projects) list.push(ReportScope.Project);
    if (modules.goals) list.push(ReportScope.Goal);
    list.push(ReportScope.Task, ReportScope.Habits);
    if (modules.notes) list.push(ReportScope.Notes);
    if (modules.budget) list.push(ReportScope.Budget, ReportScope.Taxes);
    return list;
  }, [modules.projects, modules.goals, modules.notes, modules.budget]);

  const targets = useMemo<ReportTargetOption[]>(() => {
    if (selection.scope === ReportScope.Project) {
      return projects
        .filter((project) => !project.isArchived)
        .map((project) => ({ id: project.id, label: `${project.emoji} ${project.name}` }));
    }
    if (selection.scope === ReportScope.Goal) {
      return goals.map((goal) => ({ id: goal.id, label: goal.title }));
    }
    return [];
  }, [selection.scope, projects, goals]);

  const taskOptions = useMemo(
    () =>
      selection.scope === ReportScope.Task
        ? bindableTasks(tasks.filter((task) => !task.isArchived), projects, { includeCompleted: true })
        : [],
    [selection.scope, tasks, projects]
  );

  const needsTarget = SCOPES_WITH_TARGET.includes(selection.scope);
  const subject =
    selection.scope === ReportScope.Task
      ? (tasks.find((task) => task.id === selection.targetId)?.title ?? '')
      : (targets.find((option) => option.id === selection.targetId)?.label ?? '');

  const report = useMemo(() => {
    if (needsTarget && !subject) return null;
    return buildReport(
      selection,
      {
        tasks,
        projects,
        goals,
        transactions,
        wallets,
        rates,
        notes,
        taxEntries,
        includeGoals: modules.goals,
        includeBudget: modules.budget,
        includeNotes: modules.notes,
        noProjectLabel: t('reports.time.noProject'),
        untitledNoteLabel: t('reports.notes.untitled'),
      },
      subject
    );
  }, [
    needsTarget,
    subject,
    selection,
    tasks,
    projects,
    goals,
    transactions,
    wallets,
    rates,
    notes,
    taxEntries,
    modules.goals,
    modules.budget,
    modules.notes,
    t,
  ]);

  const handleCopy = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(reportToMarkdown(report, options, t));
      toast.success(t('reports.copied'));
    } catch {
      toast.error(t('reports.copyFailed'));
    }
  };

  const tables = useMemo(
    () => (report && layout === ReportLayout.Table ? reportTables(report, options, t) : []),
    [report, layout, options, t]
  );
  const tableCard = (section: ReportSection) => (
    <ReportTableCard
      key={section}
      title={t(REPORT_SECTION_LABEL_KEY[section])}
      tables={tables.filter((table) => table.section === section)}
    />
  );
  const asTables = layout === ReportLayout.Table;

  const sectionsKey = report
    ? `${report.scope}:${selection.targetId}:${report.range.from}:${report.range.to}`
    : '';

  return (
    <div className="font-body flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-heading text-magy-lime-text">{t('reports.title')}</h2>
          <p className="text-xs text-magy-muted mt-1">
            {report ? rangeLabel(report.range) : t('reports.subtitle')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            aria-pressed={optionsOpen}
            onClick={() => setOptionsOpen((open) => !open)}
            className="bg-magy-surface border-magy-border text-magy-text"
          >
            <SlidersHorizontalIcon className="size-3.5" />
            {t('reports.options.title')}
          </Button>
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
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={!report}
              render={
                <Button
                  size="sm"
                  variant="outline"
                  className="bg-magy-surface border-magy-border text-magy-text"
                >
                  <DownloadIcon className="size-3.5" />
                  {t('reports.download')}
                  <ChevronDownIcon className="size-3.5" />
                </Button>
              }
            />
            <DropdownMenuContent className="bg-magy-surface border border-magy-border text-magy-text">
              {REPORT_FORMATS.map((format) => (
                <DropdownMenuItem
                  key={format}
                  onClick={() => report && exportReport(report, options, format, userName, t)}
                  className="cursor-pointer"
                >
                  {t(REPORT_FORMAT_LABEL_KEY[format])}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            size="sm"
            disabled={!report?.work?.days.length}
            onClick={() => report && exportWorkReport(report, userName, t)}
            title={t('reports.workPdf.hint')}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            <BriefcaseIcon className="size-3.5" />
            {t('reports.workPdf.button')}
          </Button>
        </div>
      </div>

      {optionsOpen && (
        <ReportOptionsPanel
          options={options}
          onToggleSection={customize(toggleSection)}
          onToggleColumn={customize(toggleColumn)}
          onLayoutChange={setLayout}
          onReset={customize(resetOptions)}
        />
      )}

      <ReportPresets active={activePreset} onApply={applyPreset} />

      <ReportControls
        selection={selection}
        targets={targets}
        taskOptions={taskOptions}
        scopes={scopes}
        onChange={(next) => {
          if (next.scope !== selection.scope) setActivePreset(null);
          setSelection(next);
        }}
      />

      {!report ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <FileTextIcon className="size-10 text-magy-violet-primary" />
          <p className="text-magy-muted">{t('reports.pickTarget')}</p>
        </div>
      ) : (
        <>
          {showSection(options, ReportSection.Summary) && <ReportSummary report={report} options={options} />}
          {!hasReportContent(report) && (
            <p className="text-sm text-magy-muted">{t('reports.empty')}</p>
          )}
          <div key={sectionsKey} className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {report.work && showSection(options, ReportSection.Work) &&
              (asTables ? tableCard(ReportSection.Work) : <ReportWorkSection work={report.work} options={options} />)}
            {report.tasks && <ReportTasksSection tasks={report.tasks} options={options} />}
            {asTables ? (
              [ReportSection.Habits, ReportSection.Goals, ReportSection.Budget, ReportSection.Taxes, ReportSection.Notes].map(
                tableCard
              )
            ) : (
              <>
                {report.habits && showSection(options, ReportSection.Habits) && (
                  <ReportHabitsSection habits={report.habits} options={options} />
                )}
                {report.goals && showSection(options, ReportSection.Goals) && (
                  <ReportGoalsSection goals={report.goals} options={options} />
                )}
                {report.budget && showSection(options, ReportSection.Budget) && (
                  <ReportBudgetSection budget={report.budget} options={options} />
                )}
                {report.taxes && showSection(options, ReportSection.Taxes) && (
                  <ReportTaxesSection taxes={report.taxes} options={options} />
                )}
                {report.notes && showSection(options, ReportSection.Notes) && (
                  <ReportNotesSection notes={report.notes} options={options} />
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};

// #endregion
