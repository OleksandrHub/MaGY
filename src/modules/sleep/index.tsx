import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useCustomization } from '@/hooks/useCustomization';
import { CustomizationPopover } from '@/components/customization/CustomizationPopover';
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
import { recentDates, summarizeNight, summarizeWeek, weekRows } from './utils';
import { SleepDayNav } from './components/SleepDayNav';
import { SleepNightSummary } from './components/SleepNightSummary';
import { SleepNormEditor } from './components/SleepNormEditor';
import { SleepSegmentForm } from './components/SleepSegmentForm';
import { SleepSegmentList } from './components/SleepSegmentList';
import { SleepWeekSummary } from './components/SleepWeekSummary';

const CARD_CLASS = 'bg-magy-surface border border-magy-border text-magy-text';

const shiftDate = (date: string, days: number): string => toDateString(addDays(parseDateString(date), days));

export const SleepModule: React.FC = () => {
  const t = useT();
  const norm = useSleepStore((state) => state.norm);
  const log = useSleepStore((state) => state.log);
  const setNorm = useSleepStore((state) => state.setNorm);
  const addSegment = useSleepStore((state) => state.addSegment);
  const updateSegment = useSleepStore((state) => state.updateSegment);
  const removeSegment = useSleepStore((state) => state.removeSegment);
  const fillWithNorm = useSleepStore((state) => state.fillWithNorm);
  const { values } = useCustomization(SLEEP_CUSTOMIZATION);
  const [selectedDate, setSelectedDate] = useState(todayDateString());

  const today = todayDateString();
  const segments = log[selectedDate] ?? [];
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
        <CustomizationPopover schema={SLEEP_CUSTOMIZATION} />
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
            <SleepSegmentList
              segments={segments}
              onUpdate={(segmentId, draft) => updateSegment(selectedDate, segmentId, draft)}
              onRemove={(segmentId) => removeSegment(selectedDate, segmentId)}
            />
            <SleepSegmentForm
              norm={norm}
              canFillNorm={segments.length === 0}
              onAdd={(draft) => addSegment(selectedDate, draft)}
              onFillNorm={() => fillWithNorm(selectedDate)}
            />
            {segments.length > 0 && (
              <SleepNightSummary
                summary={summarizeNight(segments, norm)}
                showAwakenings={values.sleepShowAwakenings}
              />
            )}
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
              <SleepWeekSummary
                rows={rows}
                summary={summarizeWeek(rows)}
                selectedDate={selectedDate}
                onSelect={setSelectedDate}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
