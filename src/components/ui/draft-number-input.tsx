import React, { useState } from 'react';
import { Input } from '@/components/ui/input';

interface DraftNumberInputProps {
  // The committed numeric value (0 or a default is shown when blurred & empty).
  value: number;
  // Called with the parsed number while typing; empty/NaN input is skipped.
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  placeholder?: string;
  'aria-label'?: string;
}

// Numeric input that lets the user clear the field while typing instead of
// snapping back to the previous value on every keystroke.
//
// The field keeps its own draft string while focused; the parent value only
// syncs back into the draft when it changes externally. When the field loses
// focus while empty, the last committed value is restored; a value outside
// min/max is never committed while typing and is clamped on blur.
export const DraftNumberInput: React.FC<DraftNumberInputProps> = ({
  value,
  onChange,
  min,
  max,
  step,
  className,
  placeholder,
  'aria-label': ariaLabel,
}) => {
  const [draft, setDraft] = useState(String(value));
  const [prevValue, setPrevValue] = useState(value);

  // Sync the draft when the value changes externally («adjusting state during render»).
  if (prevValue !== value) {
    setPrevValue(value);
    setDraft(String(value));
  }

  const isInRange = (num: number) => (min === undefined || num >= min) && (max === undefined || num <= max);
  const clamp = (num: number) => Math.min(max ?? num, Math.max(min ?? num, num));

  const commit = (raw: string) => {
    if (raw === '') return;
    const num = Number(raw);
    if (Number.isNaN(num) || !isInRange(num)) return;
    onChange(num);
  };

  const draftNumber = Number(draft);
  const isInvalid = draft !== '' && (Number.isNaN(draftNumber) || !isInRange(draftNumber));

  return (
    <Input
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        commit(raw);
      }}
      onBlur={() => {
        const num = Number(draft);
        if (draft === '' || Number.isNaN(num)) {
          setDraft(String(value));
          return;
        }
        if (!isInRange(num)) {
          const clamped = clamp(num);
          setDraft(String(clamped));
          onChange(clamped);
        }
      }}
      aria-invalid={isInvalid}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
    />
  );
};
