import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';
import { DEFAULT_COLUMNS, DashboardColumns, DashboardDensity, MoneyCurrency, WeeklyMeasure } from './types';

const DashboardGroup = {
  Layout: 'layout',
  Weekly: 'weekly',
  Money: 'money',
} as const;

export const DASHBOARD_CUSTOMIZATION = defineCustomization({
  scope: 'dashboard',
  moduleKey: 'dashboard',
  titleKey: 'dashboard.customize.title',
  groups: [
    { id: DashboardGroup.Layout, titleKey: 'dashboard.customize.group.layout' },
    { id: DashboardGroup.Weekly, titleKey: 'dashboard.customize.group.weekly' },
    { id: DashboardGroup.Money, titleKey: 'dashboard.customize.group.money' },
  ],
  options: {
    hideEmptyWidgets: {
      group: DashboardGroup.Layout,
      kind: OptionKind.Toggle,
      labelKey: 'dashboard.customize.hideEmptyWidgets',
      defaultValue: true,
    },
    columns: {
      group: DashboardGroup.Layout,
      kind: OptionKind.Number,
      labelKey: 'dashboard.customize.columns',
      min: DashboardColumns.One,
      max: DashboardColumns.Four,
      defaultValue: DEFAULT_COLUMNS,
    },
    density: {
      group: DashboardGroup.Layout,
      kind: OptionKind.Choice,
      labelKey: 'dashboard.customize.density',
      choices: [
        { value: DashboardDensity.Comfortable, labelKey: 'dashboard.customize.density.comfortable' },
        { value: DashboardDensity.Compact, labelKey: 'dashboard.customize.density.compact' },
      ],
      defaultValue: DashboardDensity.Comfortable,
    },
    listRows: {
      group: DashboardGroup.Layout,
      kind: OptionKind.Number,
      labelKey: 'dashboard.customize.listRows',
      min: 3,
      max: 10,
      defaultValue: 5,
    },
    weeklyMeasure: {
      group: DashboardGroup.Weekly,
      kind: OptionKind.Choice,
      labelKey: 'dashboard.customize.weeklyMeasure',
      choices: [
        { value: WeeklyMeasure.Tasks, labelKey: 'dashboard.customize.weeklyMeasure.tasks' },
        { value: WeeklyMeasure.Hours, labelKey: 'dashboard.customize.weeklyMeasure.hours' },
      ],
      defaultValue: WeeklyMeasure.Tasks,
    },
    weeklyShowFocus: {
      group: DashboardGroup.Weekly,
      kind: OptionKind.Toggle,
      labelKey: 'dashboard.customize.weeklyShowFocus',
      defaultValue: true,
    },
    hideMoney: {
      group: DashboardGroup.Money,
      kind: OptionKind.Toggle,
      labelKey: 'dashboard.customize.hideMoney',
      defaultValue: false,
    },
    moneyCurrency: {
      group: DashboardGroup.Money,
      kind: OptionKind.Choice,
      labelKey: 'dashboard.customize.moneyCurrency',
      choices: [
        { value: MoneyCurrency.UAH, labelKey: 'dashboard.customize.currency.uah' },
        { value: MoneyCurrency.USD, labelKey: 'dashboard.customize.currency.usd' },
        { value: MoneyCurrency.EUR, labelKey: 'dashboard.customize.currency.eur' },
      ],
      defaultValue: MoneyCurrency.UAH,
    },
  },
});
