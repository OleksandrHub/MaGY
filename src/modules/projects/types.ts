import type { DragReorderItemProps } from '@/hooks/types';
import type { MoveDirection } from '@/types/ordering';

export type ProjectColor = 'violet' | 'lime' | 'teal' | 'warning' | 'error';

export type IsoDateString = string;

export interface Project {
  id: string;
  name: string;
  emoji: string;
  color: ProjectColor;
  deadline?: IsoDateString;
  weeklyTargetHours?: number;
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

export interface ProjectCardDisplay {
  showDeadline: boolean;
  showProgress: boolean;
  showTaskStats: boolean;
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
