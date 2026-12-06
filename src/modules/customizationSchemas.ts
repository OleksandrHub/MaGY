import type { CustomizationSchema } from '@/types/customization';
import { NAVIGATION_CUSTOMIZATION } from '@/components/layout/navigationCustomization';
import { PROJECTS_CUSTOMIZATION } from './projects/customization';

export const CUSTOMIZATION_SCHEMAS: CustomizationSchema[] = [NAVIGATION_CUSTOMIZATION, PROJECTS_CUSTOMIZATION];
