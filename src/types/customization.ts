import type { ModuleKey } from './modules';

export type OptionKind = (typeof OptionKind)[keyof typeof OptionKind];

export const OptionKind = {
  Toggle: 'toggle',
  Choice: 'choice',
  Number: 'number',
  Order: 'order',
  Color: 'color',
} as const;

export const THEME_COLOR = '';

export const ACCENT_PALETTE = ['#C7EA46', '#BF7CE8', '#1ABC9C', '#7DD3FC', '#FDE88A', '#FB923C', '#F472B6', '#FFCACA'] as const;

export const SURFACE_PALETTE = ['#18181B', '#1F1F1F', '#2C2C2C', '#1E293B', '#2E1065', '#052E16', '#F4F4F5', '#FFFFFF'] as const;

export const TEXT_PALETTE = ['#FFFFFF', '#F5F5F5', '#D4D4D8', '#A1A1AA', '#71717A', '#3F3F46', '#18181B'] as const;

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

export interface ColorOption extends OptionBase {
  kind: typeof OptionKind.Color;
  palette: readonly string[];
  defaultValue: string;
}

export type OptionDefinition = ToggleOption | ChoiceOption | NumberOption | OrderOption | ColorOption;

export type OptionValue<Option extends OptionDefinition> = Option extends ToggleOption
  ? boolean
  : Option extends ChoiceOption<infer Value>
    ? Value
    : Option extends OrderOption<infer Value>
      ? Value[]
      : Option extends ColorOption
        ? string
        : number;

export type StoredOptionValue = OptionValue<OptionDefinition>;

export type StoredOptionValues = Record<string, StoredOptionValue>;

export interface OptionGroup {
  id: string;
  titleKey: string;
  hintKey?: string;
}

export interface CustomizationWarning {
  group?: string;
  messageKey: string;
  isActive: (values: StoredOptionValues) => boolean;
}

export interface CustomizationSchema<
  Options extends Record<string, OptionDefinition> = Record<string, OptionDefinition>,
> {
  scope: string;
  titleKey: string;
  moduleKey?: ModuleKey;
  groups?: readonly OptionGroup[];
  warnings?: readonly CustomizationWarning[];
  options: Options;
}

export type CustomizationValues<Schema extends CustomizationSchema> = {
  [Key in keyof Schema['options']]: OptionValue<Schema['options'][Key]>;
};
