import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useCustomization } from '@/hooks/useCustomization';
import { ModuleSettingsButton } from '@/components/customization/ModuleSettingsButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  addDays,
  formatShortDateString,
  parseDateString,
  todayDateString,
  toDateString,
} from '@/modules/tasks/dateUtils';
import { SLEEP_CUSTOMIZATION } from './customization';
import { useSleepStore } from './store/useSleepStore';
import { useSleepNightActions } from './hooks/useSleepNightActions';
import { NO_SEGMENTS } from './types';
import { recentDates, summarizeNight, summarizeWeek, weekRows } from './utils';
import { SleepDayNav } from './components/SleepDayNav';
import { SleepNightEditor } from './components/SleepNightEditor';
import { SleepNightSummary } from './components/SleepNightSummary';
import { SleepNormEditor } from './components/SleepNormEditor';
import { SleepWeekSummary } from './components/SleepWeekSummary';

const CARD_CLASS = 'bg-magy-surface border border-magy-border text-magy-text';

const shiftDate = (date: string, days: number): string => toDateString(addDays(parseDateString(date), days));

interface SleepModuleProps {
  onOpenSettings?: () => void;
}

export const SleepModule: React.FC<SleepModuleProps> = ({ onOpenSettings }) => {
  const t = useT();
  const norm = useSleepStore((state) => state.norm);
  const log = useSleepStore((state) => state.log);
  const setNorm = useSleepStore((state) => state.setNorm);
  const { values } = useCustomization(SLEEP_CUSTOMIZATION);
  const [selectedDate, setSelectedDate] = useState(todayDateString());
  const actions = useSleepNightActions(selectedDate);

  const today = todayDateString();
  const segments = log[selectedDate] ?? NO_SEGMENTS;
  const rows = weekRows(log, recentDates(today, values.sleepHistoryDays), norm);

  const dayLabel = (() => {
    if (selectedDate === today) return t('sleep.today');
    if (selectedDate === shiftDate(today, -1)) return t('sleep.yesterday');
    return formatShortDateString(selectedDate);
  })();

  return (
    <div className="font-body">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('sleep.title')}</h2>
        <ModuleSettingsButton onClick={onOpenSettings} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <Card className={CARD_CLASS}>
          <CardContent className="pt-6 flex flex-col gap-4">
            <SleepDayNav
              label={dayLabel}
              canGoNext={selectedDate < today}
              onPrevious={() => setSelectedDate(shiftDate(selectedDate, -1))}
              onNext={() => setSelectedDate(shiftDate(selectedDate, 1))}
            />
            {segments.length > 0 && (
              <SleepNightSummary summary={summarizeNight(segments, norm)} showAwakenings={values.sleepShowAwakenings} />
            )}
            <SleepNightEditor key={selectedDate} segments={segments} norm={norm} actions={actions} />
            <SleepNormEditor norm={norm} onChange={setNorm} />
          </CardContent>
        </Card>
        {values.sleepShowWeek && (
          <Card className={CARD_CLASS}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-heading text-magy-violet-text">
                {t('sleep.week.title', { n: values.sleepHistoryDays })}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SleepWeekSummary rows={rows} summary={summarizeWeek(rows)} selectedDate={selectedDate} onSelect={setSelectedDate} />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
