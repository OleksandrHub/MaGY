import { useT } from '@/i18n/useI18nStore';
import { useCustomization } from '@/hooks/useCustomization';
import { Button } from '@/components/ui/button';
import type { CustomizationSchema } from '@/types/customization';
import { OptionControl } from './OptionControl';

interface CustomizationPanelProps {
  schema: CustomizationSchema;
}

export const CustomizationPanel: React.FC<CustomizationPanelProps> = ({ schema }) => {
  const t = useT();
  const { values, setOption, resetToDefaults } = useCustomization(schema);

  return (
    <div className="flex flex-col gap-4">
      {Object.entries(schema.options).map(([key, option]) => (
        <OptionControl
          key={key}
          id={`${schema.scope}-${key}`}
          option={option}
          value={values[key]}
          onChange={(value) => setOption(key, value)}
        />
      ))}
      <Button
        variant="ghost"
        size="sm"
        onClick={resetToDefaults}
        className="self-start text-magy-lime-text hover:text-magy-lime-text"
      >
        {t('customization.resetToDefaults')}
      </Button>
    </div>
  );
};
