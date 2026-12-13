import { useState } from 'react';
import { CalendarIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { addDays, formatDateString, toDateString } from '@/modules/tasks/dateUtils';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { DeadlinePreset } from '../types';

interface ProjectDeadlineFieldProps {
  value?: string;
  onChange: (value: string | undefined) => void;
}

const PRESETS = [
  { days: DeadlinePreset.Week, labelKey: 'projects.deadline.week' },
  { days: DeadlinePreset.Month, labelKey: 'projects.deadline.month' },
  { days: DeadlinePreset.Quarter, labelKey: 'projects.deadline.quarter' },
] as const;

const CHIP_CLASS = 'rounded-full border px-3 py-1 text-xs transition-colors cursor-pointer';

export const ProjectDeadlineField: React.FC<ProjectDeadlineFieldProps> = ({ value, onChange }) => {
  const t = useT();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const chipClass = (isActive: boolean) =>
    cn(
      CHIP_CLASS,
      isActive
        ? 'border-magy-lime-primary bg-magy-lime-primary/15 text-magy-lime-text'
        : 'border-magy-border text-magy-muted hover:text-magy-text'
    );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => onChange(undefined)} className={chipClass(!value)}>
        {t('projects.noDeadlineShort')}
      </button>
      {PRESETS.map(({ days, labelKey }) => {
        const date = toDateString(addDays(new Date(), days));
        return (
          <button key={days} type="button" onClick={() => onChange(date)} className={chipClass(value === date)}>
            {t(labelKey)}
          </button>
        );
      })}
      <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="rounded-full border-magy-border text-magy-text font-normal">
            <CalendarIcon className="text-magy-lime-text" />
            {value ? formatDateString(value) : t('projects.deadline.pick')}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 bg-magy-surface border border-magy-border text-magy-text p-2">
          <Calendar
            mode="single"
            selected={value ? new Date(`${value}T00:00:00`) : undefined}
            onSelect={(date) => {
              if (!date) return;
              onChange(toDateString(date));
              setIsCalendarOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
};
