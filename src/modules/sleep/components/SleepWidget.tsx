import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useCustomization } from '@/hooks/useCustomization';
import { DASHBOARD_CUSTOMIZATION } from '@/modules/dashboard/customization';
import {
  addDays,
  formatShortDateString,
  parseDateString,
  todayDateString,
  toDateString,
} from '@/modules/tasks/dateUtils';
import { useSleepStore } from '../store/useSleepStore';
import { recentDates, summarizeNight, summarizeWeek, weekRows } from '../utils';
import { SleepDayNav } from './SleepDayNav';
import { SleepNightSummary } from './SleepNightSummary';
import { SleepNormEditor } from './SleepNormEditor';
import { SleepSegmentForm } from './SleepSegmentForm';
import { SleepSegmentList } from './SleepSegmentList';
import { SleepWeekSummary } from './SleepWeekSummary';

const shiftDate = (date: string, days: number): string => toDateString(addDays(parseDateString(date), days));

export const SleepWidget: React.FC = () => {
  const t = useT();
  const norm = useSleepStore((state) => state.norm);
  const log = useSleepStore((state) => state.log);
  const setNorm = useSleepStore((state) => state.setNorm);
  const addSegment = useSleepStore((state) => state.addSegment);
  const removeSegment = useSleepStore((state) => state.removeSegment);
  const fillWithNorm = useSleepStore((state) => state.fillWithNorm);
  const { values } = useCustomization(DASHBOARD_CUSTOMIZATION);
  const [selectedDate, setSelectedDate] = useState(todayDateString());

  const today = todayDateString();
  const yesterday = shiftDate(today, -1);
  const segments = log[selectedDate] ?? [];
  const night = summarizeNight(segments, norm);
  const rows = weekRows(log, recentDates(today, values.sleepHistoryDays), norm);
  const week = summarizeWeek(rows);

  const dayLabel = (() => {
    if (selectedDate === today) return t('sleep.today');
    if (selectedDate === yesterday) return t('sleep.yesterday');
    return formatShortDateString(selectedDate);
  })();

  return (
    <div className="flex flex-col gap-3">
      <SleepDayNav
        label={dayLabel}
        canGoNext={selectedDate < today}
        onPrevious={() => setSelectedDate(shiftDate(selectedDate, -1))}
        onNext={() => setSelectedDate(shiftDate(selectedDate, 1))}
      />
      <SleepSegmentList segments={segments} onRemove={(segmentId) => removeSegment(selectedDate, segmentId)} />
      <SleepSegmentForm
        norm={norm}
        canFillNorm={segments.length === 0}
        onAdd={(draft) => addSegment(selectedDate, draft)}
        onFillNorm={() => fillWithNorm(selectedDate)}
      />
      {segments.length > 0 && (
        <SleepNightSummary summary={night} showAwakenings={values.sleepShowAwakenings} />
      )}
      {values.sleepShowWeek && week && (
        <SleepWeekSummary rows={rows} summary={week} selectedDate={selectedDate} onSelect={setSelectedDate} />
      )}
      <SleepNormEditor norm={norm} onChange={setNorm} />
    </div>
  );
};
