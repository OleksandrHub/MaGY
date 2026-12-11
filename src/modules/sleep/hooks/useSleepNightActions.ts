import { useSleepStore } from '../store/useSleepStore';
import type { SleepNightActions } from '../types';

export const useSleepNightActions = (date: string): SleepNightActions => {
  const fillWithNorm = useSleepStore((state) => state.fillWithNorm);
  const setBedtime = useSleepStore((state) => state.setBedtime);
  const setWakeTime = useSleepStore((state) => state.setWakeTime);
  const addAwakening = useSleepStore((state) => state.addAwakening);
  const removeAwakening = useSleepStore((state) => state.removeAwakening);
  const clearNight = useSleepStore((state) => state.clearNight);

  return {
    onFillNorm: () => fillWithNorm(date),
    onSetBedtime: (clock) => setBedtime(date, clock),
    onSetWakeTime: (clock) => setWakeTime(date, clock),
    onAddAwakening: (awakening) => addAwakening(date, awakening),
    onRemoveAwakening: (index) => removeAwakening(date, index),
    onClear: () => clearNight(date),
  };
};
