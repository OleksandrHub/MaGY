import { useT } from '@/i18n/useI18nStore';
import { SegmentedControl } from '@/components/SegmentedControl';
import type { ChoiceItem } from '@/types/customization';

interface ChoiceControlProps {
  id: string;
  label: string;
  choices: readonly ChoiceItem[];
  value: string;
  onChange: (value: string) => void;
}

export const ChoiceControl: React.FC<ChoiceControlProps> = ({ id, label, choices, value, onChange }) => {
  const t = useT();

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <span id={id} className="text-sm text-magy-text">
        {label}
      </span>
      <SegmentedControl
        label={label}
        options={choices.map((choice) => ({ value: choice.value, label: t(choice.labelKey) }))}
        value={value}
        onChange={onChange}
      />
    </div>
  );
};
