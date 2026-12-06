import { OptionKind } from '@/types/customization';
import type {
  CustomizationSchema,
  CustomizationValues,
  OptionDefinition,
  StoredOptionValues,
} from '@/types/customization';

export const defineCustomization = <const Schema extends CustomizationSchema>(schema: Schema) => schema;

export const isNumberInRange = (value: number, min: number, max: number) =>
  Number.isFinite(value) && value >= min && value <= max;

export const isValidOptionValue = (option: OptionDefinition, value: unknown): boolean => {
  switch (option.kind) {
    case OptionKind.Toggle:
      return typeof value === 'boolean';
    case OptionKind.Choice:
      return option.choices.some((choice) => choice.value === value);
    case OptionKind.Number:
      return typeof value === 'number' && isNumberInRange(value, option.min, option.max);
  }
};

export const resolveCustomization = <Schema extends CustomizationSchema>(
  schema: Schema,
  storedValues: StoredOptionValues | undefined
): CustomizationValues<Schema> => {
  const resolvedEntries = Object.entries(schema.options).map(([key, option]) => {
    const storedValue = storedValues?.[key];
    return [key, isValidOptionValue(option, storedValue) ? storedValue : option.defaultValue];
  });
  return Object.fromEntries(resolvedEntries) as CustomizationValues<Schema>;
};
