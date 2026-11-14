import { useMemo } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { AlertTriangleIcon, CheckCircle2Icon, LightbulbIcon, SparklesIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { CARD_CLASS } from '../types';
import type { Insight, InsightsSectionProps, InsightTone } from '../types';

// #region Constants

const FULL_WEEKDAY_KEYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

const TONE_CLASS: Record<InsightTone, string> = {
  good: 'text-magy-teal-text',
  warn: 'text-magy-error-text',
  info: 'text-magy-muted',
};

const MAX_INSIGHTS = 6;

// #endregion

// #region Component

export const InsightsSection: React.FC<InsightsSectionProps> = ({
  completion,
  momentum,
  estimate,
  streaks,
  finance,
  lowestGoal,
}) => {
  const t = useT();

  const insights = useMemo(() => {
    const list: Insight[] = [];
    const total = completion.reduce((sum, value) => sum + value, 0);

    if (momentum.postponed >= 3) {
      list.push({
        tone: 'warn',
        text: t('analytics.insight.postponed', { count: momentum.postponed }),
        hint: t('analytics.insight.postponedHint'),
      });
    }

    if (finance.monthExpenses > 0 && finance.monthExpenses > finance.monthIncome) {
      const over =
        finance.monthIncome > 0
          ? Math.round(((finance.monthExpenses - finance.monthIncome) / finance.monthIncome) * 100)
          : 0;
      list.push({
        tone: 'warn',
        text:
          finance.monthIncome > 0
            ? t('analytics.insight.overspend', { pct: over })
            : t('analytics.insight.noIncome'),
        hint: t('analytics.insight.overspendHint'),
      });
    }

    if (estimate.tracked.length >= 3 && Math.abs(estimate.deviationPct) >= 15) {
      const under = estimate.deviationPct > 0;
      list.push({
        tone: 'warn',
        text: t(under ? 'analytics.insight.estimateUnder' : 'analytics.insight.estimateOver', {
          pct: Math.abs(estimate.deviationPct),
        }),
        hint: under ? t('analytics.insight.estimateUnderHint') : undefined,
      });
    }

    if (lowestGoal && lowestGoal.progress < 100) {
      list.push({
        tone: 'info',
        text: t('analytics.insight.goal', {
          title: lowestGoal.title,
          pct: lowestGoal.progress,
        }),
        hint: t('analytics.insight.goalHint'),
      });
    }

    if (momentum.lastWeek > 0 && momentum.deltaPct >= 10) {
      list.push({
        tone: 'good',
        text: t('analytics.insight.momentumUp', { pct: momentum.deltaPct }),
      });
    } else if (momentum.lastWeek > 0 && momentum.deltaPct <= -20) {
      list.push({
        tone: 'warn',
        text: t('analytics.insight.momentumDown', { pct: Math.abs(momentum.deltaPct) }),
        hint: t('analytics.insight.momentumDownHint'),
      });
    }

    if (total >= 5) {
      const best = completion.indexOf(Math.max(...completion));
      list.push({
        tone: 'info',
        text: t('analytics.insight.bestDay', {
          day: t(`weekday.${FULL_WEEKDAY_KEYS[best]}`),
          count: completion[best],
        }),
        hint: t('analytics.insight.bestDayHint'),
      });
    }

    if (streaks.active > 0) {
      list.push({
        tone: 'good',
        text: t('analytics.insight.streak', { count: streaks.active, best: streaks.best }),
      });
    }

    return list.slice(0, MAX_INSIGHTS);
  }, [completion, momentum, estimate, streaks, finance, lowestGoal, t]);

  if (insights.length === 0) return null;

  return (
    <Card className={cn(CARD_CLASS, 'md:col-span-2 xl:col-span-3')}>
      <CardContent className="flex flex-col gap-3">
        <h3 className="font-heading text-base flex items-center gap-2">
          <SparklesIcon className="size-4 text-magy-lime-text" />
          {t('analytics.insight.title')}
        </h3>
        <ul className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-3">
          {insights.map((insight) => {
            const Icon =
              insight.tone === 'good'
                ? CheckCircle2Icon
                : insight.tone === 'warn'
                  ? AlertTriangleIcon
                  : LightbulbIcon;
            return (
              <li key={insight.text} className="flex gap-3 items-start">
                <Icon className={cn('size-5 shrink-0 mt-0.5', TONE_CLASS[insight.tone])} />
                <div className="min-w-0">
                  <p className="text-sm text-magy-text">{insight.text}</p>
                  {insight.hint && <p className="text-xs text-magy-muted mt-0.5">{insight.hint}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
};

// #endregion
