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

export interface TimeWindow {
  start: string;
  end: string;
}

export interface SessionBreak {
  offset: number;
  minutes: number;
}

export interface WeekTarget {
  taskKey: string;
  weeklyMinutes: number;
  timesPerWeek?: number;
  isOptional?: boolean;
  usesBuffer?: boolean;
  window?: TimeWindow;
  breaks?: SessionBreak[];
  isRest?: boolean;
}

export type WeekTargetChanges = Partial<Omit<WeekTarget, 'taskKey'>>;

export const MAX_TIMES_PER_WEEK = 14;


export const MAX_WEEKLY_MINUTES = 7 * 24 * 60;

export interface ScheduleState {
  slots: Slot[];
  addSlot: (draft: SlotDraft) => void;
  updateSlot: (slotId: string, changes: Partial<SlotDraft>) => void;
  removeSlot: (slotId: string) => void;
  removeSlotsOn: (dates: string[]) => number;
  targets: WeekTarget[];
  setTarget: (taskKey: string, weeklyMinutes: number) => void;
  updateTarget: (taskKey: string, changes: WeekTargetChanges) => void;
  removeTarget: (taskKey: string) => void;
  remapTargetKeys: (keyMap: ReadonlyMap<string, string>) => void;
}

export interface SlotLayer {
  byDate: Map<string, Slot[]>;
  titleOf: (slot: Slot) => string;
  colorOf: (slot: Slot) => string;
  onDragStart: (event: React.DragEvent, slot: Slot) => void;
  onEdit: (slot: Slot) => void;
  isPreview?: (slot: Slot) => boolean;
}

export type SlotDialogState =
  | { mode: 'create'; date: string; start?: string }
  | { mode: 'edit'; slot: Slot };

export interface DayPattern {
  start: number;
  span: number;
  breaks: { offset: number; minutes: number }[];
}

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

export const PREVIEW_SLOT_PREFIX = 'preview-';
