import { isNumberInRange } from '@/utils/customization';

interface NumberControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export const NumberControl: React.FC<NumberControlProps> = ({ id, label, value, min, max, step, unit, onChange }) => {
  const changeIfInRange = (next: number) => {
    if (isNumberInRange(next, min, max)) onChange(next);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <label htmlFor={id} className="text-sm text-magy-text">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => changeIfInRange(Number(event.target.value))}
          className="w-40 sm:w-56 accent-magy-lime-primary cursor-pointer"
        />
        <output htmlFor={id} className="w-14 text-right text-sm tabular-nums text-magy-muted">
          {value}
          {unit && ` ${unit}`}
        </output>
      </div>
    </div>
  );
};
