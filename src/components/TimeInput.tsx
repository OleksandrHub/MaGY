import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { normalizeTime24 } from '@/lib/formatDateTime';
import { cn } from '@/lib/utils';

interface TimeInputProps {
  value?: string;
  onChange?: (value: string | undefined) => void;
  className?: string;
  id?: string;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
  'aria-label'?: string;
}

const COMPLETE_TIME_PATTERN = /^\d{2}:\d{2}$/;
const FIRST_HOUR_TENS_LIMIT = 2;
const LAST_HOUR_IN_TWENTIES = 3;

const padImpossibleHour = (digits: string): string => {
  const [first, second] = digits;
  if (first === undefined) return digits;
  const isSingleHourDigit =
    Number(first) > FIRST_HOUR_TENS_LIMIT ||
    (Number(first) === FIRST_HOUR_TENS_LIMIT && second !== undefined && Number(second) > LAST_HOUR_IN_TWENTIES);
  return isSingleHourDigit ? `0${digits}` : digits;
};

// #region Component

export const TimeInput: React.FC<TimeInputProps> = ({
  value,
  onChange,
  className,
  id,
  disabled,
  required,
  placeholder = '14:30',
  'aria-label': ariaLabel,
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (text: string) => {
    const parsed = normalizeTime24(text);
    if (parsed !== undefined) onChange?.(parsed);
    setDraft(null);
  };

  return (
    <Input
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      spellCheck={false}
      maxLength={5}
      placeholder={placeholder}
      value={draft ?? value ?? ''}
      disabled={disabled}
      required={required}
      aria-label={ariaLabel}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === '') {
          onChange?.(undefined);
          setDraft('');
          return;
        }
        const parsed = normalizeTime24(raw);
        if (parsed !== undefined && COMPLETE_TIME_PATTERN.test(raw.trim())) {
          onChange?.(parsed);
          setDraft(null);
          return;
        }
        const digits = padImpossibleHour(raw.replace(/[^\d]/g, '')).slice(0, 4);
        if (digits.length > 0 && /^\d+$/.test(raw) && raw.length <= 4) {
          const shaped = digits.length <= 2 ? digits : `${digits.slice(0, 2)}:${digits.slice(2)}`;
          if (normalizeTime24(shaped) !== undefined && digits.length === 4) {
            onChange?.(shaped);
            setDraft(null);
            return;
          }
          setDraft(shaped);
          return;
        }
        setDraft(raw);
      }}
      onBlur={(e) => {
        if (draft !== null) commit(e.target.value);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
      }}
      className={cn('[color-scheme:dark] tabular-nums', className)}
    />
  );
};

// #endregion
