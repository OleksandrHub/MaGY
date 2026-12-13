import type React from 'react';
import { DashboardWidgetsCard } from '@/modules/dashboard/components/DashboardWidgetsCard';
import { DashboardProjectsCard } from '@/modules/dashboard/components/DashboardProjectsCard';

export const MODULE_SETTINGS_EXTRAS: Partial<Record<string, React.FC[]>> = {
  dashboard: [DashboardWidgetsCard, DashboardProjectsCard],
};
