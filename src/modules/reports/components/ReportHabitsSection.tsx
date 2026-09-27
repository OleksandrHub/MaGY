import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/hooks/usePagination';
import { RepeatIcon } from 'lucide-react';
import { CARD_CLASS, CARD_TITLE_CLASS, REPORT_PAGE_SIZE } from '../types';
import type { ReportHabitsSectionProps } from '../types';

// #region Component

export const ReportHabitsSection: React.FC<ReportHabitsSectionProps> = ({ habits }) => {
  const t = useT();
  const pages = usePagination(habits, REPORT_PAGE_SIZE);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className={CARD_TITLE_CLASS}>
          <RepeatIcon className="size-4 text-magy-teal-text" />
          {t('reports.habits.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {habits.length === 0 ? (
          <p className="text-sm text-magy-muted">{t('reports.habits.empty')}</p>
        ) : (
          <>
            {pages.items.map((habit) => (
              <div key={habit.id} className="flex flex-col gap-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-magy-text truncate">{habit.title}</span>
                  <span className="text-magy-teal-text font-bold shrink-0">{habit.rate}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
                  <div className="h-full rounded-full bg-magy-teal-primary" style={{ width: `${habit.rate}%` }} />
                </div>
                <p className="text-[11px] text-magy-muted">
                  {t('reports.habits.counts', { done: habit.done, missed: habit.missed, skipped: habit.skipped })}
                  {habit.pending > 0 && ` · ${t('reports.habits.pending', { count: habit.pending })}`}
                  {habit.streak > 0 && ` · 🔥 ${habit.streak}`}
                </p>
              </div>
            ))}
            {pages.hasPages && <Pagination {...pages.props} />}
          </>
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
