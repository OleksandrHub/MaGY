import type { CustomizationSchema } from '@/types/customization';
import { NAVIGATION_CUSTOMIZATION } from '@/components/layout/navigationCustomization';
import { DASHBOARD_CUSTOMIZATION } from './dashboard/customization';
import { PROJECTS_CUSTOMIZATION } from './projects/customization';
import { APPEARANCE_CUSTOMIZATION } from './settings/appearanceCustomization';

export const CUSTOMIZATION_SCHEMAS: CustomizationSchema[] = [
  APPEARANCE_CUSTOMIZATION,
  NAVIGATION_CUSTOMIZATION,
  PROJECTS_CUSTOMIZATION,
  DASHBOARD_CUSTOMIZATION,
];
