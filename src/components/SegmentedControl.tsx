import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SegmentedOption<Value extends string> {
  value: Value;
  label: string;
}

interface SegmentedControlProps<Value extends string> {
  label: string;
  options: readonly SegmentedOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  className?: string;
}

export const SegmentedControl = <Value extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps<Value>) => (
  <div
    role="radiogroup"
    aria-label={label}
    className={cn('flex flex-wrap rounded-lg border border-magy-border overflow-hidden', className)}
  >
    {options.map((option) => (
      <Button
        key={option.value}
        variant="ghost"
        size="sm"
        role="radio"
        aria-checked={value === option.value}
        onClick={() => onChange(option.value)}
        className={cn(
          'rounded-none px-3',
          value === option.value ? 'bg-magy-surface-2 text-magy-lime-text font-semibold' : 'text-magy-muted'
        )}
      >
        {option.label}
      </Button>
    ))}
  </div>
);
