import { useT } from '@/i18n/useI18nStore';
import { TimerIcon } from 'lucide-react';
import { ChartCard } from './ChartCard';
import { BarChart } from '../charts';
import { formatMinutes } from '../utils';
import type { FocusSectionProps } from '../types';

// #region Component

export const FocusSection: React.FC<FocusSectionProps> = ({ summary }) => {
  const t = useT();

  return (
    <ChartCard
      title={t('analytics.focus.title')}
      icon={<TimerIcon className="size-4 text-magy-teal-text" />}
    >
      {summary.sessions === 0 ? (
        <p className="text-sm text-magy-muted">{t('analytics.focus.empty')}</p>
      ) : (
        <>
          <BarChart data={summary.data} />
          <p className="text-xs text-magy-muted mt-3">
            {t('analytics.focus.summary', {
              sessions: summary.sessions,
              hours: formatMinutes(summary.totalMinutes),
            })}
          </p>
        </>
      )}
    </ChartCard>
  );
};

// #endregion
