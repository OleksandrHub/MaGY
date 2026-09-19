import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon } from 'lucide-react';
import { formatDateString, parseDateString, toDateString } from '@/modules/tasks/dateUtils';

// #region Types

interface DateFieldProps {
  label: string;
  value: string;
  placeholder: string;
  min?: string;
  max?: string;
  // Omit for a required date: the «clear» button is then never offered.
  clearable?: boolean;
  onChange: (value: string) => void;
}

// #endregion

// #region Component

export const DateField: React.FC<DateFieldProps> = ({
  label,
  value,
  placeholder,
  min,
  max,
  clearable = true,
  onChange,
}) => {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <div>
      <label className="text-xs text-magy-muted mb-1 block">{label}</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start h-8 px-2 text-xs bg-magy-surface-2 border-magy-border text-magy-text hover:bg-magy-surface-hover hover:text-magy-text font-body font-normal"
          >
            <CalendarIcon className="size-3.5 text-magy-lime-text shrink-0" />
            <span className="truncate">{value ? formatDateString(value) : placeholder}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-72 bg-magy-surface border border-magy-border text-magy-text p-2"
        >
          <Calendar
            mode="single"
            selected={value ? parseDateString(value) : undefined}
            defaultMonth={value ? parseDateString(value) : undefined}
            disabled={[
              ...(min ? [{ before: parseDateString(min) }] : []),
              ...(max ? [{ after: parseDateString(max) }] : []),
            ]}
            onSelect={(date) => {
              if (!date) return;
              onChange(toDateString(date));
              setOpen(false);
            }}
          />
          {clearable && value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className="w-full text-magy-teal-text hover:text-magy-teal-text"
            >
              {t('date.clear')}
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
};

// #endregion
