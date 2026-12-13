import { create } from 'zustand';
import { readUiState, writeUiState } from '@/utils/uiState';
import { SettingsSection } from '../types';
import { isSettingsSection } from '../utils';

const SECTION_KEY = 'settings.section';

interface SettingsNavState {
  section: SettingsSection;
  query: string;
  moduleKey: string | null;
  selectSection: (section: SettingsSection) => void;
  setQuery: (query: string) => void;
  openModule: (moduleKey: string) => void;
  closeModule: () => void;
}

const initialSection = () => {
  const stored = readUiState<unknown>(SECTION_KEY, SettingsSection.General);
  return isSettingsSection(stored) ? stored : SettingsSection.General;
};

export const useSettingsNavStore = create<SettingsNavState>((set) => ({
  section: initialSection(),
  query: '',
  moduleKey: null,
  selectSection: (section) => {
    writeUiState(SECTION_KEY, section);
    set({ section, query: '', moduleKey: null });
  },
  setQuery: (query) => set({ query }),
  openModule: (moduleKey) => {
    writeUiState(SECTION_KEY, SettingsSection.Modules);
    set({ section: SettingsSection.Modules, query: '', moduleKey });
  },
  closeModule: () => set({ moduleKey: null }),
}));
