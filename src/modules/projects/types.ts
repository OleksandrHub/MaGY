import type { DragReorderItemProps } from '@/hooks/types';
import type { Task } from '@/modules/tasks/types';
import type { MoveDirection } from '@/types/ordering';

export type NamedProjectColor = 'violet' | 'lime' | 'teal' | 'warning' | 'error' | 'sky' | 'orange' | 'rose' | 'slate';

export type ProjectColor = NamedProjectColor | (string & {});

export type IsoDateString = string;

export type ProjectKind = (typeof ProjectKind)[keyof typeof ProjectKind];

export const ProjectKind = {
  Project: 'project',
  Area: 'area',
} as const;

export interface Project {
  id: string;
  name: string;
  emoji: string;
  color: ProjectColor;
  deadline?: IsoDateString;
  weeklyTargetHours?: number;
  kind?: ProjectKind;
  isArchived: boolean;
  createdAt: string;
  order?: number;
}

export type ProjectDetailTab = (typeof ProjectDetailTab)[keyof typeof ProjectDetailTab];

export const ProjectDetailTab = {
  Overview: 'overview',
  Tasks: 'tasks',
  Members: 'members',
  Chat: 'chat',
} as const;

export type ProjectSortMode = (typeof ProjectSortMode)[keyof typeof ProjectSortMode];

export const ProjectSortMode = {
  Manual: 'manual',
  Name: 'name',
  Deadline: 'deadline',
  Progress: 'progress',
  Newest: 'newest',
} as const;

export type ProjectFilter = (typeof ProjectFilter)[keyof typeof ProjectFilter];

export const ProjectFilter = {
  All: 'all',
  Overdue: 'overdue',
  WithDeadline: 'deadline',
} as const;

export interface ProjectFilterCriteria {
  query: string;
  filter: ProjectFilter;
}

export interface ProjectCardDisplay {
  showDeadline: boolean;
  showProgress: boolean;
  showTaskStats: boolean;
  showWeeklyTarget: boolean;
  showOverdue: boolean;
  showNextTask: boolean;
}

export interface ProjectOpenWork {
  overdueCount: number;
  nextTask?: Task;
}

export interface ProjectWeekProgress {
  actualMinutes: number;
  targetMinutes: number;
}

export interface ProjectCardSharing {
  role?: string;
}

export interface ProjectCardReorder {
  canMoveUp: boolean;
  canMoveDown: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  dragProps: DragReorderItemProps;
  onMove: (direction: MoveDirection) => void;
}

export interface ProjectCardActions {
  onOpen: () => void;
  onEdit: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
  onShare?: () => void;
}

export const PROJECT_COLORS: NamedProjectColor[] = ['violet', 'lime', 'teal', 'sky', 'warning', 'orange', 'error', 'rose', 'slate'];

export const PROJECT_COLUMN_BREAKPOINTS = {
  two: 1040,
  three: 1380,
  four: 1720,
} as const;

export const ACCENT_EDGE_LUMINANCE = {
  dark: 0.03,
  light: 0.9,
} as const;

export const DEFAULT_PROJECT_EMOJI = '📁';

export const PROJECT_EMOJI_SUGGESTIONS = ['📁', '💼', '📚', '💻', '🎯', '💰', '🏋️', '🏠', '❤️', '✈️', '🎨', '🎮', '🌱', '🧠', '🎬', '🚗'];

export const DeadlinePreset = {
  Week: 7,
  Month: 30,
  Quarter: 90,
} as const;
