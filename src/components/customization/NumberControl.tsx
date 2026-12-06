import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { isNumberInRange } from '@/utils/customization';

interface NumberControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}

export const NumberControl: React.FC<NumberControlProps> = ({ label, value, min, max, step, onChange }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-sm text-magy-text">{label}</span>
    <DraftNumberInput
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(next) => {
        if (isNumberInRange(next, min, max)) onChange(next);
      }}
      aria-label={label}
      className="w-20 bg-magy-surface-2 border-magy-border text-magy-text"
    />
  </div>
);
