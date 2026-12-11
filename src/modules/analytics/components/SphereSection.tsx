import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { CircleGaugeIcon } from 'lucide-react';
import { DonutWithLegend } from './Legend';
import { PeriodSwitch } from './PeriodSwitch';
import { SleepInput } from './SleepInput';
import { formatDuration } from '@/utils/duration';
import { CARD_CLASS, CARD_TITLE_CLASS, HOURS_PER_DAY } from '../types';
import type { SphereSectionProps } from '../types';
import {
  dayFillPercent,
  formatHours,
  freeHours,
  hasPlannedShare,
  isDayFull,
  perDayHours,
  plannedHours,
  sphereDonutSlices,
  totalHours,
} from '../utils';

// #region Component

export const SphereSection: React.FC<SphereSectionProps> = ({
  summary,
  period,
  onPeriodChange,
  sleepMinutes,
  loggedSleepMinutes,
  onSleepChange,
}) => {
  const t = useT();

  return (
    <Card className={CARD_CLASS}>
      <CardHeader className="gap-3">
        <CardTitle className={CARD_TITLE_CLASS}>
          <CircleGaugeIcon className="size-4 text-magy-violet-text" />
          {t('analytics.wheel.title')}
        </CardTitle>
        <PeriodSwitch value={period} onChange={onPeriodChange} />
      </CardHeader>
      <CardContent>
        <div className="mb-4 rounded-lg border border-magy-border bg-magy-surface-2/50 px-3 py-2">
          {loggedSleepMinutes === null ? (
            <SleepInput minutes={sleepMinutes} onChange={onSleepChange} />
          ) : (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-magy-text">{t('analytics.wheel.sleepLabel')}</span>
              <span className="tabular-nums text-magy-text">
                {formatDuration(loggedSleepMinutes)}
                <span className="ml-2 text-magy-muted">{t('analytics.wheel.sleepFromLog')}</span>
              </span>
            </div>
          )}
          {!summary.isDaily && (loggedSleepMinutes ?? sleepMinutes) > 0 && (
            <p className="text-xs text-magy-muted mt-1.5">{t('analytics.wheel.sleepAllHint')}</p>
          )}
        </div>
        {!summary.hasData ? (
          <p className="text-sm text-magy-muted">{t('analytics.wheel.empty')}</p>
        ) : (
          <>
            <DonutWithLegend
              slices={sphereDonutSlices(summary)}
              format={formatHours}
              center={
                summary.isDaily ? (
                  <span className="flex flex-col items-center leading-tight">
                    <span className="text-lg font-heading text-magy-text">
                      {dayFillPercent(summary)}%
                    </span>
                    <span className="text-[0.6875rem] text-magy-muted">
                      {t('analytics.wheel.ofDay', { hours: HOURS_PER_DAY })}
                    </span>
                  </span>
                ) : (
                  <span className="flex flex-col items-center leading-tight">
                    <span className="text-lg font-heading text-magy-text">
                      {t('analytics.wheel.hoursValue', { hours: totalHours(summary) })}
                    </span>
                    <span className="text-[0.6875rem] text-magy-muted">
                      {t('analytics.wheel.totalLabel')}
                    </span>
                  </span>
                )
              }
            />

            <div className="mt-4 flex flex-col gap-1.5">
              {summary.slices.map((slice) => (
                <div key={slice.label} className="flex items-center gap-2 text-xs">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="text-magy-text truncate">{slice.label}</span>
                  <span className="text-magy-muted ml-auto shrink-0">
                    {summary.isDaily
                      ? t('analytics.wheel.perDay', { hours: slice.hours, pct: slice.share })
                      : t('analytics.wheel.hoursShare', { hours: slice.hours, pct: slice.share })}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-xs text-magy-muted mt-3">
              {!summary.isDaily
                ? t('analytics.wheel.allHint')
                : isDayFull(summary)
                  ? t('analytics.wheel.full', { tracked: perDayHours(summary) })
                  : t('analytics.wheel.free', {
                      hours: freeHours(summary),
                      tracked: perDayHours(summary),
                    })}
            </p>

            {hasPlannedShare(summary) && (
              <p className="text-xs text-magy-muted mt-1.5">
                {t('analytics.wheel.plannedNote', { hours: plannedHours(summary) })}
              </p>
            )}

            {summary.restIsEmpty && (
              <p className="text-xs text-magy-warning-text mt-3 bg-magy-warning/10 border border-magy-warning/30 rounded-md px-3 py-2">
                {t('analytics.wheel.restTip')}
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
