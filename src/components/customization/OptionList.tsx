import type { CustomizationValues, CustomizationSchema, OptionDefinition, StoredOptionValue } from '@/types/customization';
import { OptionControl } from './OptionControl';

interface OptionListProps {
  scope: string;
  options: [string, OptionDefinition][];
  values: CustomizationValues<CustomizationSchema>;
  onChange: (key: string, value: StoredOptionValue) => void;
}

export const OptionList: React.FC<OptionListProps> = ({ scope, options, values, onChange }) => (
  <div className="flex flex-col gap-4">
    {options.map(([key, option]) => (
      <OptionControl
        key={key}
        id={`${scope}-${key}`}
        option={option}
        value={values[key]}
        onChange={(value) => onChange(key, value)}
      />
    ))}
  </div>
);
