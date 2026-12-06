import type { ModuleKey } from './modules';

export type OptionKind = (typeof OptionKind)[keyof typeof OptionKind];

export const OptionKind = {
  Toggle: 'toggle',
  Choice: 'choice',
  Number: 'number',
  Order: 'order',
} as const;

export interface ToggleOption {
  kind: typeof OptionKind.Toggle;
  labelKey: string;
  defaultValue: boolean;
}

export interface ChoiceItem<Value extends string = string> {
  value: Value;
  labelKey: string;
}

export interface ChoiceOption<Value extends string = string> {
  kind: typeof OptionKind.Choice;
  labelKey: string;
  choices: readonly ChoiceItem<Value>[];
  defaultValue: Value;
}

export interface NumberOption {
  kind: typeof OptionKind.Number;
  labelKey: string;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
}

export interface OrderOption<Value extends string = string> {
  kind: typeof OptionKind.Order;
  labelKey: string;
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

export interface CustomizationSchema<
  Options extends Record<string, OptionDefinition> = Record<string, OptionDefinition>,
> {
  scope: string;
  titleKey: string;
  moduleKey?: ModuleKey;
  options: Options;
}

export type CustomizationValues<Schema extends CustomizationSchema> = {
  [Key in keyof Schema['options']]: OptionValue<Schema['options'][Key]>;
};
