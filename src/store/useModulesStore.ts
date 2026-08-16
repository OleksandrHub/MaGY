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
  calendar: true,
  notes: false,
  goals: false,
  budget: false,
  analytics: false,
  blog: false,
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
    }
  )
);