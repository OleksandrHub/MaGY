import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDuration } from '@/utils/duration';
import { ClockIcon, ListChecksIcon } from 'lucide-react';
import { ReportTaskList } from './ReportTaskList';
import { CARD_CLASS, CARD_TITLE_CLASS, ReportColumn, ReportLayout, ReportSection } from '../types';
import { isOn, timeShare } from '../format';
import type { ReportTasksSectionProps } from '../types';

// #region Component

export const ReportTasksSection: React.FC<ReportTasksSectionProps> = ({ tasks, options }) => {
  const t = useT();
  const empty = tasks.completed.length + tasks.open.length + tasks.overdue.length === 0;
  const wide = options.layout === ReportLayout.Table ? 'lg:col-span-2' : '';

  return (
    <>
      {options.sections[ReportSection.Tasks] && (
        <Card className={`${CARD_CLASS} ${wide}`}>
          <CardHeader>
            <CardTitle className={CARD_TITLE_CLASS}>
              <ListChecksIcon className="size-4 text-magy-lime-text" />
              {t('reports.tasks.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {empty ? (
              <p className="text-sm text-magy-muted">{t('reports.tasks.empty')}</p>
            ) : (
              <>
                <ReportTaskList title={t('reports.tasks.completed')} rows={tasks.completed} options={options} />
                <ReportTaskList title={t('reports.tasks.overdue')} rows={tasks.overdue} options={options} />
                <ReportTaskList title={t('reports.tasks.open')} rows={tasks.open} options={options} />
              </>
            )}
          </CardContent>
        </Card>
      )}

      {options.sections[ReportSection.Time] && tasks.timeByProject.length > 0 && (
        <Card className={CARD_CLASS}>
          <CardHeader>
            <CardTitle className={CARD_TITLE_CLASS}>
              <ClockIcon className="size-4 text-magy-teal-text" />
              {t('reports.time.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {tasks.timeByProject.map(({ name, minutes }) => (
              <div key={name} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-magy-text truncate">{name}</span>
                  <span className="text-magy-muted shrink-0">
                    {formatDuration(minutes)}
                    {isOn(options, ReportColumn.TimeShare) && ` · ${timeShare(minutes, tasks.loggedMinutes)}`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-magy-teal-primary"
                    style={{ width: `${Math.round((minutes / tasks.loggedMinutes) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
};

// #endregion
