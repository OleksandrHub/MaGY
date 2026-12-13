import { useMemo } from 'react';
import { useT, useI18nStore } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/duration';
import { Button } from '@/components/ui/button';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useScheduleStore } from '@/modules/schedule/store/useScheduleStore';
import { plannedMinutesByKey, slotsOnDates, taskKeyOf } from '@/modules/schedule/utils';
import { weekPlanFact, weekDates } from '@/modules/analytics/weekPlanFact';
import { ARTICLES } from '@/modules/blog/articles';
import { useBlogStore } from '@/modules/blog/store/useBlogStore';
import { localizedArticle, sortByCreatedDesc } from '@/modules/blog/utils';
import type { BlogArticle } from '@/modules/blog/types';
import { useSupportStore } from '@/modules/support/store/useSupportStore';
import { SuggestionStatus } from '@/modules/support/types';
import { startOfWeekDateString } from '@/modules/tasks/dateUtils';
import { useDashboardOptions } from '../useDashboardOptions';

const OPEN_STATUSES: string[] = [SuggestionStatus.New, SuggestionStatus.Reviewed, SuggestionStatus.Planned];

export interface ModuleWidgetProps {
  onOpen: () => void;
}

const OpenButton: React.FC<{ onOpen: () => void; labelKey: string }> = ({ onOpen, labelKey }) => {
  const t = useT();
  return (
    <Button variant="link" size="sm" onClick={onOpen} className="h-auto self-start p-0 text-xs text-magy-teal-text">
      {t(labelKey)} →
    </Button>
  );
};

const Stat: React.FC<{ label: string; value: string; tone?: string }> = ({ label, value, tone }) => (
  <div className="flex flex-col">
    <span className="text-xs text-magy-muted">{label}</span>
    <span className={cn('text-lg font-bold tabular-nums', tone ?? 'text-magy-text')}>{value}</span>
  </div>
);

export const ScheduleWidget: React.FC<ModuleWidgetProps> = ({ onOpen }) => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const slots = useScheduleStore((state) => state.slots);
  const targets = useScheduleStore((state) => state.targets);
  const { listRows } = useDashboardOptions();
  const rows = useMemo(() => {
    const week = weekDates(startOfWeekDateString());
    const breaksCounted = new Set(targets.filter((target) => target.breaks?.length).map((target) => target.taskKey));
    const planned = plannedMinutesByKey(slotsOnDates(slots, week), tasks, breaksCounted);
    const titleByKey = new Map(tasks.map((task) => [taskKeyOf(task), task.title]));
    return targets.map((target) => ({
      key: target.taskKey,
      title: titleByKey.get(target.taskKey) ?? '',
      planned: planned.get(target.taskKey) ?? 0,
      target: target.weeklyMinutes,
    }));
  }, [tasks, slots, targets]);
  const total = rows.reduce((sum, row) => sum + row.target, 0);
  const planned = rows.reduce((sum, row) => sum + Math.min(row.planned, row.target), 0);

  return (
    <div className="flex flex-col gap-2">
      <Stat label={t('dashboard.schedule.planned')} value={`${formatDuration(planned)} / ${formatDuration(total)}`} />
      {rows.slice(0, listRows).map((row) => (
        <div key={row.key} className="flex flex-col gap-1">
          <div className="flex justify-between gap-2 text-xs">
            <span className="truncate text-magy-text">{row.title}</span>
            <span className="shrink-0 tabular-nums text-magy-muted">{formatDuration(row.planned)} / {formatDuration(row.target)}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-magy-surface-2">
            <div className="h-full rounded-full bg-magy-violet-primary" style={{ width: `${row.target ? Math.min(100, (row.planned / row.target) * 100) : 0}%` }} />
          </div>
        </div>
      ))}
      <OpenButton onOpen={onOpen} labelKey="dashboard.open" />
    </div>
  );
};

export const AnalyticsWidget: React.FC<ModuleWidgetProps> = ({ onOpen }) => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const projects = useProjectStore((state) => state.projects);
  const total = useMemo(() => weekPlanFact(tasks, projects, startOfWeekDateString()).total, [tasks, projects]);
  const ratio = total.plannedMinutes > 0 ? Math.round((total.actualMinutes / total.plannedMinutes) * 100) : 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-3 gap-2">
        <Stat label={t('dashboard.analytics.planned')} value={formatDuration(total.plannedMinutes)} />
        <Stat label={t('dashboard.analytics.actual')} value={formatDuration(total.actualMinutes)} tone="text-magy-lime-text" />
        <Stat label={t('dashboard.analytics.ratio')} value={`${ratio}%`} />
      </div>
      <OpenButton onOpen={onOpen} labelKey="dashboard.open" />
    </div>
  );
};

export const ReportsWidget: React.FC<ModuleWidgetProps> = ({ onOpen }) => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const weekStart = startOfWeekDateString();
  const done = tasks.filter((task) => task.isCompleted && (task.completedAt ?? '') >= weekStart).length;

  return (
    <div className="flex flex-col gap-2">
      <Stat label={t('dashboard.reports.doneThisWeek')} value={String(done)} />
      <OpenButton onOpen={onOpen} labelKey="dashboard.reports.open" />
    </div>
  );
};

export const BlogWidget: React.FC<ModuleWidgetProps> = ({ onOpen }) => {
  const language = useI18nStore((state) => state.language);
  const storeArticles = useBlogStore((state) => state.articles);
  const { listRows } = useDashboardOptions();
  const latest = useMemo(() => sortByCreatedDesc<BlogArticle>([...storeArticles, ...ARTICLES]).slice(0, listRows), [storeArticles, listRows]);

  return (
    <div className="flex flex-col gap-1.5">
      {latest.map((article) => (
        <button key={article.id} type="button" onClick={onOpen} className="cursor-pointer truncate text-left text-sm text-magy-text hover:text-magy-lime-text">
          {localizedArticle(article, language).title}
        </button>
      ))}
      <OpenButton onOpen={onOpen} labelKey="dashboard.open" />
    </div>
  );
};

export const SupportWidget: React.FC<ModuleWidgetProps> = ({ onOpen }) => {
  const t = useT();
  const suggestions = useSupportStore((state) => state.suggestions);
  const open = suggestions.filter((item) => OPEN_STATUSES.includes(item.status)).length;
  const done = suggestions.filter((item) => item.status === SuggestionStatus.Done).length;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <Stat label={t('dashboard.support.open')} value={String(open)} />
        <Stat label={t('dashboard.support.done')} value={String(done)} tone="text-magy-lime-text" />
      </div>
      <OpenButton onOpen={onOpen} labelKey="dashboard.open" />
    </div>
  );
};
