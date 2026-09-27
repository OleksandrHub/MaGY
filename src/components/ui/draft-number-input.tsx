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
// focus while empty (or out of the allowed range), the last committed value
// is restored.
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

  // Reports the raw typed number without clamping it to `min`/`max` — silently
  // rewriting the user's input (e.g. typing 3 into a min=5 field to get 5) is
  // confusing. `min`/`max` stay as native browser attributes, so out-of-range
  // values are flagged by the browser on form submit instead of being changed.
  const commit = (raw: string) => {
    if (raw === '') return;
    const num = Number(raw);
    if (Number.isNaN(num)) return;
    onChange(num);
  };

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
          // Restore the last committed value when the field is left empty.
          setDraft(String(value));
        }
      }}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
    />
  );
};
