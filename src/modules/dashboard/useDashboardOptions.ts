import { useCustomization } from '@/hooks/useCustomization';
import { DASHBOARD_CUSTOMIZATION } from './customization';

export const useDashboardOptions = () => useCustomization(DASHBOARD_CUSTOMIZATION).values;
