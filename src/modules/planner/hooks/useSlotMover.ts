import { useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { addDays, parseDateString, startOfWeek, toDateString } from '@/modules/tasks/dateUtils';
import { useSlotStore } from '../store/useSlotStore';
import { overlappingSlots, suggestMoves } from '../conflicts';
import { usePlanningContext } from './usePlanningContext';
import type { Slot, SlotConflict, SlotDraft } from '../types';

const DAYS_PER_WEEK = 7;

const weekOf = (date: string): string[] => {
  const monday = startOfWeek(parseDateString(date));
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => toDateString(addDays(monday, index)));
};

export const useSlotMover = () => {
  const tasks = useTaskStore((state) => state.tasks);
  const slots = useSlotStore((state) => state.slots);
  const updateSlot = useSlotStore((state) => state.updateSlot);
  const context = usePlanningContext();
  const [conflict, setConflict] = useState<SlotConflict | null>(null);

  const moveSlot = (slot: Slot, changes: Partial<SlotDraft>) => {
    const moved = { ...slot, ...changes };
    updateSlot(slot.id, changes);
    const after = slots.map((item) => (item.id === slot.id ? moved : item));
    const overlaps = overlappingSlots(after, moved);
    if (overlaps.length === 0) return;
    setConflict({
      moved,
      previous: { date: slot.date, start: slot.start },
      moves: suggestMoves(overlaps, after, tasks, weekOf(moved.date), context),
    });
  };

  const applyMoves = () => {
    conflict?.moves.forEach((move) => move.to && updateSlot(move.slot.id, move.to));
    setConflict(null);
  };

  const keepOverlap = () => setConflict(null);

  const undoMove = () => {
    if (conflict) updateSlot(conflict.moved.id, conflict.previous);
    setConflict(null);
  };

  return { moveSlot, conflict, applyMoves, keepOverlap, undoMove };
};
