import { useRef } from 'react';
import { toDateString } from '@/modules/tasks/dateUtils';
import { clockFromMinutes, minutesFromClock } from '@/modules/tasks/utils';
import type { Slot } from './types';
import { useScheduleStore } from './store/useScheduleStore';

const SNAP_MINUTES = 30;
const LAST_START_MINUTES = 23 * 60 + 30;

export const useSlotDrag = () => {
  const dragged = useRef<Slot | null>(null);
  const updateSlot = useScheduleStore((state) => state.updateSlot);

  const onDragStart = (event: React.DragEvent, slot: Slot) => {
    dragged.current = slot;
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDrop = (event: React.DragEvent, date: Date, hour: number) => {
    event.preventDefault();
    const slot = dragged.current;
    dragged.current = null;
    if (!slot) return false;
    const rect = event.currentTarget.getBoundingClientRect();
    const minuteInHour = Math.min(59, Math.max(0, ((event.clientY - rect.top) / rect.height) * 60));
    const start = Math.min(LAST_START_MINUTES, hour * 60 + Math.round(minuteInHour / SNAP_MINUTES) * SNAP_MINUTES);
    const delta = start - (minutesFromClock(slot.start) ?? 0);
    updateSlot(slot.id, {
      date: toDateString(date),
      start: clockFromMinutes(start),
      breaks: slot.breaks?.map((pause) => ({ ...pause, start: clockFromMinutes((minutesFromClock(pause.start) ?? 0) + delta) })),
    });
    return true;
  };

  return { onDragStart, onDrop };
};
