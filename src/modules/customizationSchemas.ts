import type { CustomizationSchema } from '@/types/customization';
import { NAVIGATION_CUSTOMIZATION } from '@/components/layout/navigationCustomization';
import { PROJECTS_CUSTOMIZATION } from './projects/customization';
import { SLEEP_CUSTOMIZATION } from './sleep/customization';
import { TASKS_CUSTOMIZATION } from './tasks/customization';
import { APPEARANCE_CUSTOMIZATION } from './settings/appearanceCustomization';

export const CUSTOMIZATION_SCHEMAS: CustomizationSchema[] = [
  APPEARANCE_CUSTOMIZATION,
  NAVIGATION_CUSTOMIZATION,
  PROJECTS_CUSTOMIZATION,
  SLEEP_CUSTOMIZATION,
  TASKS_CUSTOMIZATION,
];
