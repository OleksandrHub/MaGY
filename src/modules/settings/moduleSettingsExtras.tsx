import type React from 'react';
import { DashboardWidgetsCard } from '@/modules/dashboard/components/DashboardWidgetsCard';

export const MODULE_SETTINGS_EXTRAS: Partial<Record<string, React.FC>> = {
  dashboard: DashboardWidgetsCard,
};
