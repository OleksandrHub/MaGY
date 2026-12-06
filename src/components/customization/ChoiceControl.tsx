import { useT } from '@/i18n/useI18nStore';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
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
    <div>
      <span className="text-xs text-magy-muted mb-2 block">{label}</span>
      <RadioGroup value={value} onValueChange={onChange} className="flex flex-col gap-2.5">
        {choices.map((choice) => {
          const choiceId = `${id}-${choice.value}`;
          return (
            <label key={choice.value} htmlFor={choiceId} className="flex items-center gap-3 cursor-pointer">
              <RadioGroupItem
                id={choiceId}
                value={choice.value}
                className="border-magy-border text-magy-lime-text"
              />
              <span className="text-sm text-magy-text">{t(choice.labelKey)}</span>
            </label>
          );
        })}
      </RadioGroup>
    </div>
  );
};
