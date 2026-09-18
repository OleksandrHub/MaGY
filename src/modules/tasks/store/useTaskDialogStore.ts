import { create } from 'zustand';
import type { TaskDialogState } from '../types';

export { TaskDialogKind } from '../types';

export const useTaskDialogStore = create<TaskDialogState>((set) => ({
  kind: null,
  task: null,
  open: (kind, task) => set({ kind, task }),
  close: () => set({ kind: null, task: null }),
}));
