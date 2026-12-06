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
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm text-magy-text">
          {label}
        </label>
        <output htmlFor={id} className="text-sm tabular-nums text-magy-muted">
          {value}
          {unit && ` ${unit}`}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => changeIfInRange(Number(event.target.value))}
        className="w-full accent-magy-lime-primary cursor-pointer"
      />
    </div>
  );
};
