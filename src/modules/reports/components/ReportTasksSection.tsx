import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDuration } from '@/utils/duration';
import { ClockIcon, ListChecksIcon } from 'lucide-react';
import { ReportTaskList } from './ReportTaskList';
import { CARD_CLASS, CARD_TITLE_CLASS } from '../types';
import type { ReportTasksSectionProps } from '../types';

// #region Component

export const ReportTasksSection: React.FC<ReportTasksSectionProps> = ({ tasks }) => {
  const t = useT();
  const empty = tasks.completed.length + tasks.open.length + tasks.overdue.length === 0;

  return (
    <>
      <Card className={CARD_CLASS}>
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
              <ReportTaskList title={t('reports.tasks.completed')} rows={tasks.completed} />
              <ReportTaskList title={t('reports.tasks.overdue')} rows={tasks.overdue} />
              <ReportTaskList title={t('reports.tasks.open')} rows={tasks.open} />
            </>
          )}
        </CardContent>
      </Card>

      {tasks.timeByProject.length > 0 && (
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
                  <span className="text-magy-muted shrink-0">{formatDuration(minutes)}</span>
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
