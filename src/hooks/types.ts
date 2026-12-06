import type React from 'react';

// #region Types

export type DragReorderItemProps = Pick<
  React.HTMLAttributes<HTMLElement>,
  'draggable' | 'onDragStart' | 'onDragOver' | 'onDragLeave' | 'onDrop' | 'onDragEnd'
>;

export interface DragReorderOptions {
  onMove: (draggedId: string, targetId: string) => void;
  canDrop?: (draggedId: string, targetId: string) => boolean;
}

export interface AppBootstrap {
  offerNewDeviceSync: boolean;
  dismissNewDeviceSync: () => void;
  // True once IndexedDB is read. The UI waits for this, never for Firebase —
  // see docs/dev/startup-gating.md.
  localReady: boolean;
}

export interface PaginationState<T> {
  items: T[];
  props: {
    total: number;
    page: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
  };
  hasPages: boolean;
  resetPage: () => void;
}

// #endregion

// #region Constants

export const COMMUNITY_INIT_TIMEOUT_MS = 2000;

// #endregion
