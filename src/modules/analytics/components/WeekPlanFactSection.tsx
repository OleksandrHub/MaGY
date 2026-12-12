import { useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, ScaleIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { formatDuration } from '@/utils/duration';
import { addDays, formatShortDateString, parseDateString, startOfWeekDateString, toDateString } from '@/modules/tasks/dateUtils';
import type { Task } from '@/modules/tasks/types';
import type { Project } from '@/modules/projects/types';
import { ChartCard } from './ChartCard';
import { PlanFactRow } from './PlanFactRow';
import { biggestOverrun, biggestShortfall, biggestUnderplanned, deltaOf, weekPlanFact } from '../weekPlanFact';

interface WeekPlanFactSectionProps {
  tasks: Task[];
  projects: Project[];
  sleepMinutesOf: (date: string) => number | null;
}

const DAYS_PER_WEEK = 7;

const largest = (values: number[]) => Math.max(1, ...values);

export const WeekPlanFactSection: React.FC<WeekPlanFactSectionProps> = ({ tasks, projects, sleepMinutesOf }) => {
  const t = useT();
  const [weekOffset, setWeekOffset] = useState(0);

  const weekStart = toDateString(addDays(parseDateString(startOfWeekDateString()), weekOffset * DAYS_PER_WEEK));
  const week = weekPlanFact(tasks, projects, weekStart);
  const projectScale = largest(week.projects.flatMap((row) => [row.plannedMinutes, row.actualMinutes, row.targetMinutes]));
  const dayScale = largest(week.days.flatMap((day) => [day.plannedMinutes, day.actualMinutes]));
  const shortfall = biggestShortfall(week.projects);
  const overrun = biggestOverrun(week.projects);
  const underplanned = biggestUnderplanned(week.projects);
  const projectName = (row: (typeof week.projects)[number]) =>
    row.project ? `${row.project.emoji} ${row.project.name}` : t('analytics.planFact.noProject');

  return (
    <ChartCard title={t('analytics.planFact.title')} icon={<ScaleIcon className="size-4 text-magy-lime-text" />}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="icon-xs" onClick={() => setWeekOffset(weekOffset - 1)} aria-label={t('analytics.planFact.prev')}>
            <ChevronLeftIcon className="size-4" />
          </Button>
          <span className="text-sm text-magy-text">
            {formatShortDateString(weekStart)} – {formatShortDateString(week.days[DAYS_PER_WEEK - 1].date)}
          </span>
          <Button variant="ghost" size="icon-xs" onClick={() => setWeekOffset(weekOffset + 1)} disabled={weekOffset >= 0} aria-label={t('analytics.planFact.next')}>
            <ChevronRightIcon className="size-4" />
          </Button>
        </div>
        {week.total.plannedMinutes === 0 && week.total.actualMinutes === 0 ? (
          <p className="text-sm text-magy-muted">{t('analytics.planFact.empty')}</p>
        ) : (
          <>
            <p className="text-sm text-magy-text">
              {t('analytics.planFact.total', {
                actual: formatDuration(week.total.actualMinutes),
                planned: formatDuration(week.total.plannedMinutes),
              })}
            </p>
            {underplanned && (
              <p className="text-xs text-magy-warning-text">
                {t('analytics.planFact.underplanned', {
                  name: projectName(underplanned),
                  planned: formatDuration(underplanned.plannedMinutes),
                  target: formatDuration(underplanned.targetMinutes),
                })}
              </p>
            )}
            {(shortfall || overrun) && (
              <p className="text-xs text-magy-muted">
                {shortfall && t('analytics.planFact.shortfall', { name: projectName(shortfall), time: formatDuration(-deltaOf(shortfall)) })}
                {shortfall && overrun && ' '}
                {overrun && t('analytics.planFact.overrun', { name: projectName(overrun), time: formatDuration(deltaOf(overrun)) })}
              </p>
            )}
            <section className="flex flex-col gap-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-magy-muted">{t('analytics.planFact.byProject')}</h4>
              {week.projects.map((row) => (
                <PlanFactRow
                  key={row.projectId}
                  label={projectName(row)}
                  entry={row}
                  scaleMinutes={projectScale}
                  targetMinutes={row.targetMinutes}
                  targetLabel={row.targetMinutes > 0 ? t('analytics.planFact.target', { time: formatDuration(row.targetMinutes) }) : undefined}
                />
              ))}
            </section>
            <section className="flex flex-col gap-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-magy-muted">{t('analytics.planFact.byDay')}</h4>
              {week.days.map((day) => {
                const sleep = sleepMinutesOf(day.date);
                return (
                  <PlanFactRow
                    key={day.date}
                    label={formatShortDateString(day.date)}
                    entry={day}
                    scaleMinutes={dayScale}
                    extra={sleep === null ? undefined : t('analytics.planFact.sleep', { time: formatDuration(sleep) })}
                  />
                );
              })}
            </section>
          </>
        )}
      </div>
    </ChartCard>
  );
};
