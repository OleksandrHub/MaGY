import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ModuleConfig, ModuleKey } from '../types/modules';

interface ModuleState {
  modules: ModuleConfig;
  toggleModule: (moduleKey: ModuleKey) => void;
  enableAllModules: () => void;
}

const defaultModules: ModuleConfig = {
  tasks: true,
  projects: true,
  dashboard: true,
  pomodoro: false,
  calendar: false,
  notes: true,
  goals: false,
  budget: false,
  analytics: false,
  reports: true,
  blog: true,
  community: false,
  support: true,
  sleep: true,
  schedule: true,
};

export const useModuleStore = create<ModuleState>()(
  persist(
    (set) => ({
      modules: defaultModules,

      toggleModule: (moduleKey: ModuleKey) =>
        set((state) => ({
          modules: {
            ...state.modules,
            [moduleKey]: !state.modules[moduleKey],
          },
        })),

      enableAllModules: () =>
        set(() => ({
          modules: Object.fromEntries(Object.keys(defaultModules).map((key) => [key, true])) as unknown as ModuleConfig,
        })),
    }),
    {
      name: 'magy-modules-storage',
      merge: (persisted, current) => {
        const saved = persisted as Partial<ModuleState> | undefined;
        return { ...current, ...saved, modules: { ...current.modules, ...saved?.modules } };
      },
    }
  )
);