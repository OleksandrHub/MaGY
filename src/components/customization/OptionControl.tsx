import { useT } from '@/i18n/useI18nStore';
import { OptionKind } from '@/types/customization';
import type { OptionDefinition, StoredOptionValue } from '@/types/customization';
import { ToggleControl } from './ToggleControl';
import { ChoiceControl } from './ChoiceControl';
import { NumberControl } from './NumberControl';
import { OrderControl } from './OrderControl';
import { ColorControl } from './ColorControl';

interface OptionControlProps {
  id: string;
  option: OptionDefinition;
  value: StoredOptionValue;
  onChange: (value: StoredOptionValue) => void;
}

export const OptionControl: React.FC<OptionControlProps> = ({ id, option, value, onChange }) => {
  const t = useT();
  const label = t(option.labelKey);

  switch (option.kind) {
    case OptionKind.Toggle:
      return <ToggleControl id={id} label={label} checked={value === true} onChange={onChange} />;
    case OptionKind.Choice:
      return (
        <ChoiceControl id={id} label={label} choices={option.choices} value={String(value)} onChange={onChange} />
      );
    case OptionKind.Number:
      return (
        <NumberControl
          id={id}
          label={label}
          value={Number(value)}
          min={option.min}
          max={option.max}
          step={option.step}
          unit={option.unit}
          onChange={onChange}
        />
      );
    case OptionKind.Order:
      return (
        <OrderControl
          label={label}
          items={option.items}
          value={Array.isArray(value) ? value : []}
          onChange={onChange}
        />
      );
    case OptionKind.Color:
      return <ColorControl id={id} label={label} palette={option.palette} value={String(value)} onChange={onChange} />;
  }
};
