import { OptionKind, THEME_COLOR } from '@/types/customization';
import type {
  CustomizationSchema,
  CustomizationValues,
  OptionDefinition,
  OrderOption,
  StoredOptionValue,
  StoredOptionValues,
} from '@/types/customization';

export const defineCustomization = <const Schema extends CustomizationSchema>(schema: Schema) => schema;

export const isNumberInRange = (value: number, min: number, max: number) =>
  Number.isFinite(value) && value >= min && value <= max;

const resolveOrder = (option: OrderOption, storedValue: unknown): string[] => {
  const knownValues = option.items.map((item) => item.value);
  if (!Array.isArray(storedValue)) return knownValues;
  const storedKnownValues = [...new Set(storedValue)].filter((value): value is string =>
    knownValues.includes(value)
  );
  const newValues = knownValues.filter((value) => !storedKnownValues.includes(value));
  return [...storedKnownValues, ...newValues];
};

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

export const isHexColor = (value: unknown): value is string => typeof value === 'string' && HEX_COLOR_PATTERN.test(value);

const isColorValue = (value: unknown): value is string => value === THEME_COLOR || isHexColor(value);

export const resolveOptionValue = (option: OptionDefinition, storedValue: unknown): StoredOptionValue => {
  switch (option.kind) {
    case OptionKind.Toggle:
      return typeof storedValue === 'boolean' ? storedValue : option.defaultValue;
    case OptionKind.Choice:
      return option.choices.find((choice) => choice.value === storedValue)?.value ?? option.defaultValue;
    case OptionKind.Number:
      return typeof storedValue === 'number' && isNumberInRange(storedValue, option.min, option.max)
        ? storedValue
        : option.defaultValue;
    case OptionKind.Order:
      return resolveOrder(option, storedValue);
    case OptionKind.Color:
      return isColorValue(storedValue) ? storedValue : option.defaultValue;
  }
};

export const resolveCustomization = <Schema extends CustomizationSchema>(
  schema: Schema,
  storedValues: StoredOptionValues | undefined
): CustomizationValues<Schema> => {
  const resolvedEntries = Object.entries(schema.options).map(([key, option]) => [
    key,
    resolveOptionValue(option, storedValues?.[key]),
  ]);
  return Object.fromEntries(resolvedEntries) as CustomizationValues<Schema>;
};

const searchKeysOfOption = (option: OptionDefinition): string[] => {
  switch (option.kind) {
    case OptionKind.Choice:
      return [option.labelKey, ...option.choices.map((choice) => choice.labelKey)];
    case OptionKind.Order:
      return [option.labelKey, ...option.items.map((item) => item.labelKey)];
    default:
      return [option.labelKey];
  }
};

export const optionEntriesOf = (schema: CustomizationSchema, groupId?: string) =>
  Object.entries(schema.options).filter(([, option]) => groupId === undefined || option.group === groupId);

export const groupTitleKeyOf = (schema: CustomizationSchema, groupId: string) =>
  schema.groups?.find((group) => group.id === groupId)?.titleKey ?? schema.titleKey;

export const searchKeysOf = (schema: CustomizationSchema, groupId?: string): string[] => [
  schema.titleKey,
  ...(groupId ? [groupTitleKeyOf(schema, groupId)] : (schema.groups ?? []).map((group) => group.titleKey)),
  ...optionEntriesOf(schema, groupId).flatMap(([, option]) => searchKeysOfOption(option)),
];
