import { WidgetKey } from '../types';
import { AnalyticsWidget, BlogWidget, ReportsWidget, ScheduleWidget, SupportWidget } from './moduleWidgets';
import type { ModuleWidgetProps } from './moduleWidgets';

export const MODULE_WIDGETS: Partial<Record<WidgetKey, { component: React.FC<ModuleWidgetProps>; view: string }>> = {
  [WidgetKey.Schedule]: { component: ScheduleWidget, view: 'schedule' },
  [WidgetKey.Analytics]: { component: AnalyticsWidget, view: 'analytics' },
  [WidgetKey.Reports]: { component: ReportsWidget, view: 'reports' },
  [WidgetKey.Blog]: { component: BlogWidget, view: 'blog' },
  [WidgetKey.Support]: { component: SupportWidget, view: 'support' },
};
