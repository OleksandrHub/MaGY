import type { ModuleKey } from './modules';

export type OptionKind = (typeof OptionKind)[keyof typeof OptionKind];

export const OptionKind = {
  Toggle: 'toggle',
  Choice: 'choice',
  Number: 'number',
  Order: 'order',
} as const;

interface OptionBase {
  labelKey: string;
  group?: string;
  isHidden?: (values: StoredOptionValues) => boolean;
}

export interface ToggleOption extends OptionBase {
  kind: typeof OptionKind.Toggle;
  defaultValue: boolean;
}

export interface ChoiceItem<Value extends string = string> {
  value: Value;
  labelKey: string;
}

export interface ChoiceOption<Value extends string = string> extends OptionBase {
  kind: typeof OptionKind.Choice;
  choices: readonly ChoiceItem<Value>[];
  defaultValue: Value;
}

export interface NumberOption extends OptionBase {
  kind: typeof OptionKind.Number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  defaultValue: number;
}

export interface OrderOption<Value extends string = string> extends OptionBase {
  kind: typeof OptionKind.Order;
  items: readonly ChoiceItem<Value>[];
}

export type OptionDefinition = ToggleOption | ChoiceOption | NumberOption | OrderOption;

export type OptionValue<Option extends OptionDefinition> = Option extends ToggleOption
  ? boolean
  : Option extends ChoiceOption<infer Value>
    ? Value
    : Option extends OrderOption<infer Value>
      ? Value[]
      : number;

export type StoredOptionValue = OptionValue<OptionDefinition>;

export type StoredOptionValues = Record<string, StoredOptionValue>;

export interface OptionGroup {
  id: string;
  titleKey: string;
}

export interface CustomizationSchema<
  Options extends Record<string, OptionDefinition> = Record<string, OptionDefinition>,
> {
  scope: string;
  titleKey: string;
  moduleKey?: ModuleKey;
  groups?: readonly OptionGroup[];
  options: Options;
}

export type CustomizationValues<Schema extends CustomizationSchema> = {
  [Key in keyof Schema['options']]: OptionValue<Schema['options'][Key]>;
};
