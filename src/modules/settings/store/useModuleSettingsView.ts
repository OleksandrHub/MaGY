import { create } from 'zustand';

interface ModuleSettingsViewState {
  moduleKey: string | null;
  open: (moduleKey: string) => void;
  close: () => void;
}

export const useModuleSettingsView = create<ModuleSettingsViewState>((set) => ({
  moduleKey: null,
  open: (moduleKey) => set({ moduleKey }),
  close: () => set({ moduleKey: null }),
}));
