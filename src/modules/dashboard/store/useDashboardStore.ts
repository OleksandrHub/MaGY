import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Available dashboard widgets (order in the array = display order). */
export type WidgetKey =
  | 'today'
  | 'projects'
  | 'pomodoro'
  | 'calendar'
  | 'weekly'
  | 'inbox'
  | 'notes'
  | 'tax'
  | 'money';

/** Default widget lineup shown on the first run. */
export const DEFAULT_WIDGETS: WidgetKey[] = [
  'today',
  'projects',
  'pomodoro',
  'weekly',
  'inbox',
  'money',
  'tax',
];

/** Whether each widget is displayed at full width (true) or half (false). */
export type WidgetWidths = Record<WidgetKey, boolean>;

const DEFAULT_WIDTHS: WidgetWidths = {
  today: false,
  projects: false,
  pomodoro: false,
  calendar: true,
  weekly: true,
  inbox: false,
  notes: false,
  tax: false,
  money: false,
};

interface DashboardState {
  /** Enabled widgets in display order. */
  widgets: WidgetKey[];
  /** Full-width flags per widget. */
  widths: WidgetWidths;
  /** Tasks pinned to «Today» (manual focus / My Day). */
  pinnedTaskIds: string[];
  /** Edit mode: rearrange, resize, add/remove widgets. */
  editMode: boolean;
  setEditMode: (enabled: boolean) => void;
  toggleWidget: (key: WidgetKey) => void;
  toggleWidth: (key: WidgetKey) => void;
  /** Moves a widget one step in the given direction (reorder). */
  moveWidget: (key: WidgetKey, direction: 'up' | 'down') => void;
  /** Reorders a widget to a concrete index (drag-and-drop). */
  moveWidgetToIndex: (key: WidgetKey, targetIndex: number) => void;
  pinTask: (taskId: string) => void;
  unpinTask: (taskId: string) => void;
  resetWidgets: () => void;
}

export const useDashboardStore = create<DashboardState>()(
  persist(
    (set, get) => ({
      widgets: DEFAULT_WIDGETS,
      widths: DEFAULT_WIDTHS,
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
        const target = direction === 'up' ? index - 1 : index + 1;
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

      pinTask: (taskId) => {
        if (get().pinnedTaskIds.includes(taskId)) return;
        set({ pinnedTaskIds: [...get().pinnedTaskIds, taskId] });
      },

      unpinTask: (taskId) =>
        set({ pinnedTaskIds: get().pinnedTaskIds.filter((id) => id !== taskId) }),

      resetWidgets: () =>
        set({ widgets: DEFAULT_WIDGETS, widths: DEFAULT_WIDTHS }),
    }),
    {
      name: 'magy-dashboard-storage',
      /** Edit mode is a transient UI state — never persisted. */
      partialize: (state) => ({
        widgets: state.widgets,
        widths: state.widths,
        pinnedTaskIds: state.pinnedTaskIds,
      }),
      /**
       * Migration for users with an older saved lineup: newly added widgets
       * are appended to the stored order instead of being dropped.
       */
      migrate: (persisted) => {
        const state = persisted as Partial<{
          widgets: WidgetKey[];
          widths: WidgetWidths;
          pinnedTaskIds: string[];
        }>;
        const stored = state.widgets ?? [];
        const missing = (Object.keys(DEFAULT_WIDTHS) as WidgetKey[]).filter((key) => !stored.includes(key));
        return {
          widgets: missing.length > 0 ? [...stored, ...missing] : stored,
          widths: { ...DEFAULT_WIDTHS, ...(state.widths ?? {}) },
          pinnedTaskIds: state.pinnedTaskIds ?? [],
        };
      },
    }
  )
);
