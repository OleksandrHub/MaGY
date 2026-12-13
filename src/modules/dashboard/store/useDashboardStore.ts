import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DashboardState, WidgetPlacement } from '../types';
import { DEFAULT_PLACEMENT, DEFAULT_WIDGETS, WIDGET_META, WidgetKey } from '../types';

// #region Store

export const useDashboardStore = create<DashboardState>()(
  persist(
    (set, get) => ({
      widgets: DEFAULT_WIDGETS,
      placement: DEFAULT_PLACEMENT,
      pinnedTaskIds: [],
      editMode: false,

      setEditMode: (editMode) => set({ editMode }),

      toggleWidget: (key) =>
        set((state) => ({
          widgets: state.widgets.includes(key)
            ? state.widgets.filter((w) => w !== key)
            : [...state.widgets, key],
        })),

      placeWidget: (key, column, beforeKey) => {
        const widgets = get().widgets.filter((w) => w !== key);
        const index = beforeKey ? widgets.indexOf(beforeKey) : -1;
        widgets.splice(index === -1 ? widgets.length : index, 0, key);
        set({ widgets, placement: { ...get().placement, [key]: column } });
      },

      pinTask: (taskId) => {
        if (get().pinnedTaskIds.includes(taskId)) return;
        set({ pinnedTaskIds: [...get().pinnedTaskIds, taskId] });
      },

      unpinTask: (taskId) =>
        set({ pinnedTaskIds: get().pinnedTaskIds.filter((id) => id !== taskId) }),

      resetWidgets: () => set({ widgets: DEFAULT_WIDGETS, placement: DEFAULT_PLACEMENT }),
    }),
    {
      name: 'magy-dashboard-storage',
      version: 2,
      partialize: (state) => ({
        widgets: state.widgets,
        placement: state.placement,
        pinnedTaskIds: state.pinnedTaskIds,
      }),
      migrate: (persisted) => {
        const state = persisted as Partial<{
          widgets: WidgetKey[];
          placement: WidgetPlacement;
          pinnedTaskIds: string[];
        }>;
        const stored = (state.widgets ?? DEFAULT_WIDGETS).filter((key) => key in WIDGET_META);
        const placement: WidgetPlacement =
          state.placement ?? Object.fromEntries(stored.map((key, index) => [key, index % 3]));
        return { widgets: stored, placement, pinnedTaskIds: state.pinnedTaskIds ?? [] };
      },
    }
  )
);

// #endregion
