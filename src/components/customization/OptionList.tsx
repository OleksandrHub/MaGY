import { cn } from '@/lib/utils';
import { OptionKind } from '@/types/customization';
import type { CustomizationValues, CustomizationSchema, OptionDefinition, StoredOptionValue } from '@/types/customization';
import { OptionControl } from './OptionControl';

interface OptionListProps {
  scope: string;
  options: [string, OptionDefinition][];
  values: CustomizationValues<CustomizationSchema>;
  onChange: (key: string, value: StoredOptionValue) => void;
}

const isFullWidth = (option: OptionDefinition) => option.kind === OptionKind.Order;

export const OptionList: React.FC<OptionListProps> = ({ scope, options, values, onChange }) => (
  <div className="@container">
    <div className="grid gap-x-10 gap-y-4 @3xl:grid-cols-2 items-start">
      {options.map(([key, option]) => (
        <div key={key} className={cn(isFullWidth(option) && '@3xl:col-span-2')}>
          <OptionControl
            id={`${scope}-${key}`}
            option={option}
            value={values[key]}
            onChange={(value) => onChange(key, value)}
          />
        </div>
      ))}
    </div>
  </div>
);
