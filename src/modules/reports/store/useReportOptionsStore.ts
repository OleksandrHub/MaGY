import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_REPORT_OPTIONS, REPORT_OPTIONS_STORAGE_NAME } from '../types';
import type { ReportOptionsState } from '../types';

// #region Store

export const useReportOptionsStore = create<ReportOptionsState>()(
  persist(
    (set) => ({
      ...DEFAULT_REPORT_OPTIONS,

      toggleSection: (section) =>
        set((state) => ({ sections: { ...state.sections, [section]: !state.sections[section] } })),
      toggleField: (field) =>
        set((state) => ({ fields: { ...state.fields, [field]: !state.fields[field] } })),
      setLayout: (layout) => set({ layout }),
      resetOptions: () => set(DEFAULT_REPORT_OPTIONS),
    }),
    {
      name: REPORT_OPTIONS_STORAGE_NAME,
      merge: (persisted, current) => {
        const saved = persisted as Partial<ReportOptionsState> | undefined;
        return {
          ...current,
          ...saved,
          sections: { ...current.sections, ...saved?.sections },
          fields: { ...current.fields, ...saved?.fields },
        };
      },
    }
  )
);

// #endregion
