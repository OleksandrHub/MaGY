export const SLOT_STORAGE_KEY = 'magy-slots-storage';

export const DEFAULT_SLOT_MINUTES = 60;

export interface Slot {
  id: string;
  taskId: string;
  date: string;
  start: string;
  minutes: number;
}

export type SlotDraft = Omit<Slot, 'id'>;

export interface SlotState {
  slots: Slot[];
  addSlot: (draft: SlotDraft) => void;
  updateSlot: (slotId: string, changes: Partial<SlotDraft>) => void;
  removeSlot: (slotId: string) => void;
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
