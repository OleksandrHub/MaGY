export const SCHEDULE_STORAGE_KEY = 'magy-schedule-storage';

export const DEFAULT_SLOT_MINUTES = 60;
export const MIN_SLOT_MINUTES = 5;
export const MAX_SLOT_MINUTES = 24 * 60;

export interface SlotBreak {
  start: string;
  minutes: number;
}

export interface Slot {
  id: string;
  taskId: string;
  date: string;
  start: string;
  minutes: number;
  breaks?: SlotBreak[];
}

export type SlotDraft = Omit<Slot, 'id'>;

export interface WeekTarget {
  taskKey: string;
  weeklyMinutes: number;
}

export const MAX_WEEKLY_MINUTES = 7 * 24 * 60;

export interface ScheduleState {
  slots: Slot[];
  addSlot: (draft: SlotDraft) => void;
  updateSlot: (slotId: string, changes: Partial<SlotDraft>) => void;
  removeSlot: (slotId: string) => void;
  removeSlotsOn: (dates: string[]) => number;
  targets: WeekTarget[];
  setTarget: (taskKey: string, weeklyMinutes: number) => void;
  removeTarget: (taskKey: string) => void;
}

export interface SlotLayer {
  byDate: Map<string, Slot[]>;
  titleOf: (slot: Slot) => string;
  colorOf: (slot: Slot) => string;
  onDragStart: (event: React.DragEvent, slot: Slot) => void;
  onEdit: (slot: Slot) => void;
}

export type SlotDialogState =
  | { mode: 'create'; date: string; start?: string }
  | { mode: 'edit'; slot: Slot };
