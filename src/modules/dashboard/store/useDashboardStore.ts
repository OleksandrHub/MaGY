import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DashboardState, WidgetWidths } from '../types';
import { DEFAULT_COLUMNS, DEFAULT_WIDGETS, DEFAULT_WIDTHS, WidgetKey } from '../types';
import { MoveDirection } from '@/types/ordering';

// #region Store

export const useDashboardStore = create<DashboardState>()(
  persist(
    (set, get) => ({
      widgets: DEFAULT_WIDGETS,
      widths: DEFAULT_WIDTHS,
      columns: DEFAULT_COLUMNS,
      pinnedTaskIds: [],
      editMode: false,

      setEditMode: (editMode) => set({ editMode }),

      toggleWidget: (key) =>
        set((state) => ({
          widgets: state.widgets.includes(key)
            ? state.widgets.filter((w) => w !== key)
            : [...state.widgets, key],
        })),

      toggleWidth: (key) =>
        set((state) => ({
          widths: { ...state.widths, [key]: !state.widths[key] },
        })),

      moveWidget: (key, direction) => {
        const widgets = [...get().widgets];
        const index = widgets.indexOf(key);
        const target = direction === MoveDirection.Up ? index - 1 : index + 1;
        if (index === -1 || target < 0 || target >= widgets.length) return;
        const [moved] = widgets.splice(index, 1);
        widgets.splice(target, 0, moved);
        set({ widgets });
      },

      moveWidgetToIndex: (key, targetIndex) => {
        const widgets = [...get().widgets];
        const index = widgets.indexOf(key);
        if (index === -1) return;
        const [moved] = widgets.splice(index, 1);
        const clamped = Math.max(0, Math.min(targetIndex, widgets.length));
        widgets.splice(clamped, 0, moved);
        set({ widgets });
      },

      setColumns: (columns) => set({ columns }),

      pinTask: (taskId) => {
        if (get().pinnedTaskIds.includes(taskId)) return;
        set({ pinnedTaskIds: [...get().pinnedTaskIds, taskId] });
      },

      unpinTask: (taskId) =>
        set({ pinnedTaskIds: get().pinnedTaskIds.filter((id) => id !== taskId) }),

      resetWidgets: () =>
        set({ widgets: DEFAULT_WIDGETS, widths: DEFAULT_WIDTHS, columns: DEFAULT_COLUMNS }),
    }),
    {
      name: 'magy-dashboard-storage',
      version: 1,
      // Edit mode is a transient UI state — never persisted.
      partialize: (state) => ({
        widgets: state.widgets,
        widths: state.widths,
        columns: state.columns,
        pinnedTaskIds: state.pinnedTaskIds,
      }),
      // Migration for users with an older saved lineup: newly added widgets
      // are appended to the stored order instead of being dropped. v1: the
      // calendar and weekly widgets stop being full-width so they pack into
      // the masonry columns.
      migrate: (persisted, version) => {
        const state = persisted as Partial<{
          widgets: WidgetKey[];
          widths: WidgetWidths;
          columns: DashboardState['columns'];
          pinnedTaskIds: string[];
        }>;
        const stored = state.widgets ?? [];
        const missing = (Object.keys(DEFAULT_WIDTHS) as WidgetKey[]).filter((key) => !stored.includes(key));
        const widths = { ...DEFAULT_WIDTHS, ...(state.widths ?? {}) };
        if (version < 1) {
          widths[WidgetKey.Calendar] = false;
          widths[WidgetKey.Weekly] = false;
        }
        return {
          widgets: missing.length > 0 ? [...stored, ...missing] : stored,
          widths,
          columns: state.columns ?? DEFAULT_COLUMNS,
          pinnedTaskIds: state.pinnedTaskIds ?? [],
        };
      },
    }
  )
);

// #endregion
