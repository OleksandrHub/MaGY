import { useMemo } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { useTaskStore } from '@/store/useTaskStore';
import { useScheduleStore } from '@/modules/schedule/store/useScheduleStore';
import { WEEKDAY_KEYS } from '@/modules/settings/types';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { useCustomization } from '@/hooks/useCustomization';
import { useMinuteOfDay } from '@/hooks/useMinuteOfDay';
import { usePersistedState } from '@/hooks/usePersistedState';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/duration';
import { isBoolean } from '@/utils/uiState';
import { TASKS_CUSTOMIZATION } from '../customization';
import { currentAndNext, dayPlanOf } from '../dayPlan';
import { todayDateString } from '../dateUtils';
import { longStretches } from '../planHints';
import { DayCapacityRows } from './DayCapacityRows';
import { DayCapacityWarnings } from './DayCapacityWarnings';

const MINUTES_PER_HOUR = 60;

export const DayCapacity: React.FC = () => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const { values } = useCustomization(TASKS_CUSTOMIZATION);
  const [open, setOpen] = usePersistedState<boolean>('tasks.capacityOpen', false, isBoolean);
  const now = useMinuteOfDay();
  const today = todayDateString();
  const targets = useScheduleStore((state) => state.targets);
  const restKeys = useMemo(
    () => new Set(targets.filter((target) => target.isRest).map((target) => target.taskKey)),
    [targets]
  );
  const { rows, workRows, total, unassigned, overlaps } = useMemo(
    () => dayPlanOf(tasks, today, restKeys),
    [tasks, today, restKeys]
  );

  if (!values.showDayCapacity) return null;

  const weekday = WEEKDAY_KEYS[(new Date().getDay() + 6) % 7];
  const planned = total + unassigned;
  const capacityMinutes = values.dayCapacityHours * MINUTES_PER_HOUR;
  const stretches = values.planHints ? longStretches(workRows, values.maxStretchHours * MINUTES_PER_HOUR) : [];
  const isOverloaded = values.planHints && planned > capacityMinutes;
  const hasWarnings = overlaps.length > 0 || stretches.length > 0 || isOverloaded;
  const { current, next } = currentAndNext(rows, now);
  const summary = [
    current && t('budget.now', { title: current.isBreak ? t('budget.break') : current.title, time: current.end }),
    next && t('budget.next', { title: next.title, time: next.start }),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="mb-4 px-4 py-2 bg-magy-surface border border-magy-border rounded-xl">
      <Button
        variant="ghost"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="w-full h-auto flex-wrap justify-start gap-x-2 px-0 py-1 whitespace-normal hover:bg-transparent!"
      >
        <span className="text-sm font-bold text-magy-text shrink-0">
          {t('budget.title')}
          <span className="ml-2 text-xs font-normal text-magy-muted">
            {t('budget.day', { day: t(`weekday.${weekday}`) })}
          </span>
        </span>
        <span className="flex-1 min-w-0 truncate text-left text-xs font-normal text-magy-muted max-sm:invisible">{summary}</span>
        {hasWarnings && <span aria-hidden>⚠️</span>}
        {planned > 0 && (
          <span className="text-xs font-bold text-magy-teal-text tabular-nums shrink-0">
            {t('budget.planned', { time: formatDuration(planned) })}
          </span>
        )}
        <ChevronDownIcon className={cn('size-4 shrink-0 text-magy-muted transition-transform', open && 'rotate-180')} />
      </Button>

      {open && (
        <div className="pb-2">
          {rows.length === 0 && unassigned === 0 ? (
            <p className="mt-2 text-xs text-magy-muted">{t('budget.empty')}</p>
          ) : (
            <DayCapacityRows rows={rows} currentId={current?.blockId} />
          )}
          <DayCapacityWarnings
            overlaps={overlaps}
            stretches={stretches}
            overload={isOverloaded ? { planned, capacity: capacityMinutes } : null}
            unassigned={unassigned}
          />
        </div>
      )}
    </div>
  );
};
