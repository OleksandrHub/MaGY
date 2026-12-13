import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';
import { DEFAULT_COLUMNS, DashboardColumns } from './types';

export const DASHBOARD_CUSTOMIZATION = defineCustomization({
  scope: 'dashboard',
  moduleKey: 'dashboard',
  titleKey: 'dashboard.customize.title',
  options: {
    hideEmptyWidgets: {
      kind: OptionKind.Toggle,
      labelKey: 'dashboard.customize.hideEmptyWidgets',
      defaultValue: true,
    },
    columns: {
      kind: OptionKind.Number,
      labelKey: 'dashboard.customize.columns',
      min: DashboardColumns.One,
      max: DashboardColumns.Four,
      defaultValue: DEFAULT_COLUMNS,
    },
  },
});
