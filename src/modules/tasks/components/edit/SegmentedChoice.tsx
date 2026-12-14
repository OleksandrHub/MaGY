import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SegmentedChoiceProps<T extends string> {
  label: string;
  options: readonly { value: T; labelKey: string }[];
  value: T;
  onChange: (value: T) => void;
}

export const SegmentedChoice = <T extends string>({ label, options, value, onChange }: SegmentedChoiceProps<T>) => {
  const t = useT();

  return (
    <div>
      <label className="text-xs text-magy-muted mb-1 block">{label}</label>
      <div className="flex flex-wrap gap-1 rounded-lg border border-magy-border p-1">
        {options.map((option) => (
          <Button
            key={option.value}
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex-1',
              value === option.value ? 'bg-magy-lime-primary! text-magy-dark-bg! font-bold' : 'text-magy-muted'
            )}
          >
            {t(option.labelKey)}
          </Button>
        ))}
      </div>
    </div>
  );
};
