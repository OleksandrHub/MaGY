import { useT } from '@/i18n/useI18nStore';
import { ListFilterIcon } from 'lucide-react';
import { ChartCard } from './ChartCard';
import { DonutWithLegend } from './Legend';
import type { PrioritySectionProps } from '../types';

// #region Component

export const PrioritySection: React.FC<PrioritySectionProps> = ({ summary }) => {
  const t = useT();

  return (
    <ChartCard
      title={t('analytics.priority.title')}
      icon={<ListFilterIcon className="size-4 text-magy-violet-text" />}
    >
      {summary.total === 0 ? (
        <p className="text-sm text-magy-muted">{t('analytics.priority.empty')}</p>
      ) : (
        <>
          <DonutWithLegend
            slices={summary.slices}
            format={String}
            center={
              <span className="flex flex-col items-center leading-tight">
                <span className="text-lg font-heading text-magy-text">{summary.total}</span>
                <span className="text-[0.6875rem] text-magy-muted">
                  {t('analytics.priority.open')}
                </span>
              </span>
            }
          />
          <p className="text-xs text-magy-muted mt-3">{t('analytics.priority.hint')}</p>
        </>
      )}
    </ChartCard>
  );
};

// #endregion
