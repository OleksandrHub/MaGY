import { Input } from '@/components/ui/input';
import { normalizeTime24 } from '@/lib/formatDateTime';
import { cn } from '@/lib/utils';

interface TimeInputProps {
  /** Time slot in "HH:mm" (24h). Empty string / undefined = no time. */
  value?: string;
  onChange?: (value: string | undefined) => void;
  className?: string;
  id?: string;
  disabled?: boolean;
  required?: boolean;
  'aria-label'?: string;
}

/**
 * Single time input for the whole app — always 24-hour ("14:30").
 * Native time pickers follow the browser/OS locale (en-US → AM/PM),
 * so `lang="en-GB"` forces the 24h UI in Chromium-based browsers;
 * the value stays "HH:mm" everywhere regardless of display.
 */
export const TimeInput: React.FC<TimeInputProps> = ({
  value,
  onChange,
  className,
  id,
  disabled,
  required,
  'aria-label': ariaLabel,
}) => (
  <Input
    id={id}
    type="time"
    lang="en-GB"
    step={60}
    value={value ?? ''}
    disabled={disabled}
    required={required}
    aria-label={ariaLabel}
    onChange={(e) => onChange?.(normalizeTime24(e.target.value))}
    onBlur={(e) => {
      const normalized = normalizeTime24(e.target.value);
      const current = value ?? '';
      // Re-clamp manually typed "2:30 pm" → "14:30" on blur.
      if (normalized !== undefined && normalized !== current) onChange?.(normalized);
      else if (normalized === undefined && e.target.value.trim() === '' && current !== '') {
        onChange?.(undefined);
      }
    }}
    className={cn('[color-scheme:dark]', className)}
  />
);
