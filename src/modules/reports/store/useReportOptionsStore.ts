import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_REPORT_OPTIONS, LEGACY_FIELD_COLUMN, REPORT_OPTIONS_STORAGE_NAME } from '../types';
import type { ReportColumn, ReportOptionsState, ReportSection } from '../types';

// #region Internal helpers

const legacyColumns = (fields: Record<string, boolean> | undefined): Partial<Record<ReportColumn, boolean>> =>
  Object.fromEntries(
    Object.entries(fields ?? {})
      .filter(([field]) => LEGACY_FIELD_COLUMN[field])
      .map(([field, enabled]) => [LEGACY_FIELD_COLUMN[field], enabled])
  );

// #endregion

// #region Store

export const useReportOptionsStore = create<ReportOptionsState>()(
  persist(
    (set) => ({
      ...DEFAULT_REPORT_OPTIONS,

      toggleSection: (section) =>
        set((state) => ({ sections: { ...state.sections, [section]: !state.sections[section] } })),
      setSections: (enabled) =>
        set((state) => ({
          sections: Object.fromEntries(
            Object.keys(state.sections).map((section) => [section, enabled.includes(section as ReportSection)])
          ) as Record<ReportSection, boolean>,
        })),
      toggleColumn: (column) =>
        set((state) => ({ columns: { ...state.columns, [column]: !state.columns[column] } })),
      setLayout: (layout) => set({ layout }),
      resetOptions: () => set(DEFAULT_REPORT_OPTIONS),
    }),
    {
      name: REPORT_OPTIONS_STORAGE_NAME,
      partialize: (state) => ({ sections: state.sections, columns: state.columns, layout: state.layout }),
      merge: (persisted, current) => {
        const saved = persisted as
          | (Partial<ReportOptionsState> & { fields?: Record<string, boolean> })
          | undefined;
        return {
          ...current,
          layout: saved?.layout ?? current.layout,
          sections: { ...current.sections, ...saved?.sections },
          columns: { ...current.columns, ...legacyColumns(saved?.fields), ...saved?.columns },
        };
      },
    }
  )
);

// #endregion
