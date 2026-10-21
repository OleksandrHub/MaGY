import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/hooks/usePagination';
import { formatDuration } from '@/utils/duration';
import { BriefcaseIcon } from 'lucide-react';
import { CARD_CLASS, CARD_TITLE_CLASS, REPORT_PAGE_SIZE, ReportColumn } from '../types';
import { isOn, showWorkTaskTitle, timeShare, workDayEntries, workDayLabel } from '../format';
import type { ReportWorkSectionProps } from '../types';

// #region Component

export const ReportWorkSection: React.FC<ReportWorkSectionProps> = ({ work, options }) => {
  const t = useT();
  const days = usePagination(work.days, REPORT_PAGE_SIZE);
  const items = usePagination(work.items, REPORT_PAGE_SIZE);
  const withTask = showWorkTaskTitle(work);

  return (
    <Card className={`${CARD_CLASS} lg:col-span-2`}>
      <CardHeader>
        <CardTitle className={CARD_TITLE_CLASS}>
          <BriefcaseIcon className="size-4 text-magy-lime-text" />
          {t('reports.work.title')}
          {work.minutes > 0 && (
            <span className="ml-auto text-sm font-bold text-magy-lime-text">{formatDuration(work.minutes)}</span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {work.days.length === 0 ? (
          <p className="text-sm text-magy-muted">{t('reports.work.empty')}</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {isOn(options, ReportColumn.WorkDays) && (
              <div className="flex flex-col gap-2 min-w-0">
                <h4 className="text-xs font-bold text-magy-muted uppercase tracking-wide">
                  {t('reports.work.byDay')} · {work.days.length}
                </h4>
                {days.items.map((day) => (
                  <div key={day.id} className="rounded-lg border border-magy-border bg-magy-surface-2 px-3 py-2 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-magy-text font-bold truncate">
                        {workDayLabel(day.date)}
                        {withTask && <span className="font-normal text-magy-muted"> · {day.title}</span>}
                      </span>
                      <span className="text-magy-lime-text font-bold shrink-0">{formatDuration(day.minutes)}</span>
                    </div>
                    <ul className="mt-1.5 flex flex-col gap-0.5">
                      {workDayEntries(day, options).map((entry, index) => (
                        <li key={`${entry.title}-${index}`} className="flex items-center justify-between gap-2 text-xs min-w-0">
                          <span className="text-magy-text truncate">{entry.title}</span>
                          {entry.minutes > 0 && (
                            <span className="text-magy-muted shrink-0">{formatDuration(entry.minutes)}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {days.hasPages && <Pagination {...days.props} />}
              </div>
            )}

            {isOn(options, ReportColumn.WorkItems) && work.items.length > 0 && (
              <div className="flex flex-col gap-2 min-w-0">
                <h4 className="text-xs font-bold text-magy-muted uppercase tracking-wide">
                  {t('reports.work.byItem')} · {work.items.length}
                </h4>
                {items.items.map((item) => (
                  <div key={item.title} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-magy-text truncate">{item.title}</span>
                      <span className="text-magy-muted shrink-0">
                        {formatDuration(item.minutes)} · {t('reports.work.daysCount')}: {item.days}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-magy-lime-primary"
                        style={{ width: timeShare(item.minutes, work.minutes) }}
                      />
                    </div>
                  </div>
                ))}
                {items.hasPages && <Pagination {...items.props} />}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
