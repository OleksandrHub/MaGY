import { useMemo } from 'react';
import { useCustomizationStore } from '@/store/useCustomizationStore';
import { resolveCustomization } from '@/utils/customization';
import type { CustomizationSchema, OptionValue } from '@/types/customization';

export const useCustomization = <Schema extends CustomizationSchema>(schema: Schema) => {
  const storedValues = useCustomizationStore((state) => state.valuesByScope[schema.scope]);
  const setValue = useCustomizationStore((state) => state.setValue);
  const resetScope = useCustomizationStore((state) => state.resetScope);

  const values = useMemo(() => resolveCustomization(schema, storedValues), [schema, storedValues]);

  const setOption = <Key extends keyof Schema['options'] & string>(
    key: Key,
    value: OptionValue<Schema['options'][Key]>
  ) => setValue(schema.scope, key, value);

  const resetToDefaults = () => resetScope(schema.scope);

  return { values, setOption, resetToDefaults };
};
