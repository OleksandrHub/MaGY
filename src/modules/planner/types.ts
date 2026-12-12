import type { BlockFact } from '@/modules/tasks/types';

export const SLOT_STORAGE_KEY = 'magy-slots-storage';

export const DEFAULT_SLOT_MINUTES = 60;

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
  fact?: BlockFact;
}

export type SlotDraft = Omit<Slot, 'id' | 'fact'>;

export interface SlotState {
  slots: Slot[];
  addSlot: (draft: SlotDraft) => void;
  logSession: (draft: SlotDraft) => void;
  updateSlot: (slotId: string, changes: Partial<SlotDraft>) => void;
  removeSlot: (slotId: string) => void;
  removeSlotsOn: (dates: string[]) => number;
  setSlotFact: (slotId: string, fact: BlockFact) => void;
  remapTaskIds: (taskIdMap: ReadonlyMap<string, string>) => void;
}

export const PREVIEW_SLOT_PREFIX = 'preview-';

export interface SlotLayer {
  byDate: Map<string, Slot[]>;
  titleOf: (slot: Slot) => string;
  colorOf: (slot: Slot) => string;
  onDragStart: (event: React.DragEvent, slot: Slot) => void;
  onEdit: (slot: Slot) => void;
  hidesTask: (task: { id: string; seriesId?: string }, date: string) => boolean;
  isPreview?: (slot: Slot) => boolean;
}

export type SlotDialogState =
  | { mode: 'create'; date: string; start?: string }
  | { mode: 'edit'; slot: Slot };

export interface PlanCandidate {
  taskId: string;
  importance: number;
  isRest: boolean;
  remainingMinutes: number;
  remainingTimes: number;
  allowedWindow?: { start: string; end: string };
  pattern?: DayPattern;
  usesBuffer?: boolean;
  isFiller?: boolean;
}

export interface DayPattern {
  start: number;
  span: number;
  breaks: { offset: number; minutes: number }[];
}

export interface FixedSlot {
  date: string;
  start: string;
  minutes: number;
  isRest: boolean;
  breaks?: SlotBreak[];
  usesBuffer?: boolean;
}

export interface AutoPlanInput {
  weekStart: string;
  candidates: PlanCandidate[];
  fixedSlots: FixedSlot[];
  sleep: { start: string; end: string };
  limits: { dayCapacityMinutes: number; maxStretchMinutes: number; weeklyBufferMinutes: number };
}

export interface WeekCapacity {
  awakeMinutes: number;
  bufferMinutes: number;
  availableMinutes: number;
  requestedMinutes: number;
}

export interface AutoPlanResult {
  proposals: SlotDraft[];
  unplaced: { taskId: string; minutes: number }[];
  unfilled: { taskId: string; minutes: number }[];
  capacity: WeekCapacity;
}

export interface SlotMove {
  slot: Slot;
  to: { date: string; start: string } | null;
}

export interface SlotConflict {
  moved: Slot;
  previous: { date: string; start: string };
  moves: SlotMove[];
}
