import type { Slot } from './types';

export const slotsByDate = (slots: Slot[]): Map<string, Slot[]> => {
  const map = new Map<string, Slot[]>();
  for (const slot of slots) map.set(slot.date, [...(map.get(slot.date) ?? []), slot]);
  return map;
};
