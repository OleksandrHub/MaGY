import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Project, ProjectColor } from '../types';
import { useI18nStore } from '@/i18n/useI18nStore';
import { useTaskStore } from '@/store/useTaskStore';

interface ProjectState {
  projects: Project[];
  addProject: (name: string, emoji: string, color: ProjectColor, deadline?: string) => void;
  updateProject: (id: string, updates: Partial<Pick<Project, 'name' | 'emoji' | 'color' | 'deadline'>>) => void;
  deleteProject: (id: string) => void;
  toggleArchive: (id: string) => void;
}

/** Hex per palette key — used for card accents and progress bars. */
export const PROJECT_COLOR_HEX: Record<ProjectColor, string> = {
  violet: '#BF7CE8',
  lime: '#C7EA46',
  teal: '#1ABC9C',
  warning: '#FDE88A',
  error: '#FFCACA',
};

/** The five life-area categories created on first run. */
const seedDefaults = (): Project[] => {
  const t = useI18nStore.getState().t;
  const now = new Date().toISOString();
  return [
    { id: 'p-money', name: t('projects.defaults.money'), emoji: '💰', color: 'lime', isArchived: false, createdAt: now },
    { id: 'p-health', name: t('projects.defaults.health'), emoji: '🏥', color: 'teal', isArchived: false, createdAt: now },
    { id: 'p-growth', name: t('projects.defaults.growth'), emoji: '📚', color: 'violet', isArchived: false, createdAt: now },
    { id: 'p-rest', name: t('projects.defaults.rest'), emoji: '🌴', color: 'warning', isArchived: false, createdAt: now },
    { id: 'p-other', name: t('projects.defaults.other'), emoji: '📂', color: 'error', isArchived: false, createdAt: now },
  ];
};

export const useProjectStore = create<ProjectState>()(
  persist(
    (set) => ({
      projects: seedDefaults(),

      addProject: (name, emoji, color, deadline) =>
        set((state) => ({
          projects: [
            ...state.projects,
            {
              id: crypto.randomUUID(),
              name,
              emoji,
              color,
              deadline,
              isArchived: false,
              createdAt: new Date().toISOString(),
            },
          ],
        })),

      updateProject: (id, updates) =>
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === id ? { ...project, ...updates } : project
          ),
        })),

      deleteProject: (id) => {
        set((state) => ({ projects: state.projects.filter((project) => project.id !== id) }));
        // Detach the project's tasks so they are not left orphaned.
        useTaskStore.setState((state) => ({
          tasks: state.tasks.map((task) =>
            task.projectId === id ? { ...task, projectId: undefined } : task
          ),
        }));
      },

      toggleArchive: (id) =>
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === id ? { ...project, isArchived: !project.isArchived } : project
          ),
        })),
    }),
    { name: 'magy-projects-storage' }
  )
);
