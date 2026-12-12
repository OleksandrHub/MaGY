import { useCustomization } from '@/hooks/useCustomization';
import { useSleepStore } from '@/modules/sleep/store/useSleepStore';
import { TASKS_CUSTOMIZATION } from '@/modules/tasks/customization';
import type { AutoPlanInput } from '../types';

const MINUTES_PER_HOUR = 60;

export const usePlanningContext = (): Pick<AutoPlanInput, 'sleep' | 'limits'> => {
  const sleep = useSleepStore((state) => state.norm);
  const { values } = useCustomization(TASKS_CUSTOMIZATION);
  return {
    sleep,
    limits: {
      dayCapacityMinutes: values.dayCapacityHours * MINUTES_PER_HOUR,
      maxStretchMinutes: values.maxStretchHours * MINUTES_PER_HOUR,
      weeklyBufferMinutes: values.weeklyBufferHours * MINUTES_PER_HOUR,
    },
  };
};
