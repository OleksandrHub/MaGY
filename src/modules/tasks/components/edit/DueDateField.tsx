import { useState } from 'react';
import { CalendarIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatDateString, parseDateString, toDateString } from '../../dateUtils';

interface DueDateFieldProps {
  value?: string;
  onChange: (value?: string) => void;
}

export const DueDateField: React.FC<DueDateFieldProps> = ({ value, onChange }) => {
  const t = useT();
  const [open, setOpen] = useState(false);
  const selected = value ? parseDateString(value) : undefined;

  const pick = (next?: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <div>
      <label className="text-xs text-magy-muted mb-1 block">{t('create.deadline')}</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start bg-magy-surface border-magy-border text-magy-text font-normal"
          >
            <CalendarIcon className="text-magy-lime-text" />
            {value ? formatDateString(value) : t('create.pickDate')}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 bg-magy-surface border border-magy-border text-magy-text p-2">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            onSelect={(date) => {
              if (date) pick(toDateString(date));
            }}
          />
          {value && (
            <Button type="button" variant="ghost" size="sm" onClick={() => pick()} className="w-full text-magy-teal-text">
              {t('create.clearDate')}
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
};
