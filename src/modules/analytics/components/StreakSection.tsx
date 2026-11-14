import { useT } from '@/i18n/useI18nStore';
import { FlameIcon } from 'lucide-react';
import { ChartCard } from './ChartCard';
import { STAT_BOX_CLASS } from '../types';
import type { StreakSectionProps } from '../types';

// #region Component

export const StreakSection: React.FC<StreakSectionProps> = ({ summary }) => {
  const t = useT();

  return (
    <ChartCard
      title={t('analytics.streak.title')}
      icon={<FlameIcon className="size-4 text-magy-warning-text" />}
    >
      {summary.best === 0 ? (
        <p className="text-sm text-magy-muted">{t('analytics.streak.empty')}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className={STAT_BOX_CLASS}>
              <p className="text-[0.6875rem] uppercase text-magy-muted">
                {t('analytics.streak.best')}
              </p>
              <p className="text-lg font-heading text-magy-warning-text">
                🔥 {t('analytics.streak.days', { days: summary.best })}
              </p>
            </div>
            <div className={STAT_BOX_CLASS}>
              <p className="text-[0.6875rem] uppercase text-magy-muted">
                {t('analytics.streak.active')}
              </p>
              <p className="text-lg font-heading text-magy-lime-text">{summary.active}</p>
            </div>
          </div>
          {summary.topTitle && (
            <p className="text-xs text-magy-muted truncate">
              {t('analytics.streak.leader', { title: summary.topTitle })}
            </p>
          )}
        </div>
      )}
    </ChartCard>
  );
};

// #endregion
