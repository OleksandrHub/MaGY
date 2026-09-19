import { create } from 'zustand';
import { toast } from 'sonner';
import type { Project, ProjectColor } from '../types';
import { useI18nStore } from '@/i18n/useI18nStore';
import { useTaskStore } from '@/store/useTaskStore';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { db } from '@/lib/db';

interface ProjectState {
  projects: Project[];
  /** Loads projects from IndexedDB (migrating legacy localStorage on first run). */
  init: () => Promise<void>;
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

/** Reads the pre-Dexie projects from localStorage (one-time migration). */
const readLegacyProjects = (): Project[] => {
  const raw = localStorage.getItem('magy-projects-storage');
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    const list: Project[] = Array.isArray(parsed) ? parsed : (parsed?.state?.projects ?? []);
    return list;
  } catch {
    return [];
  }
};

/** Project store backed by the Dexie `projects` table (see useTaskStore). */
export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: seedDefaults(),

  init: async () => {
    const stored = await db.projects.toArray();
    if (stored.length > 0) {
      set({ projects: stored });
      localStorage.removeItem('magy-projects-storage');
      return;
    }
    const legacy = readLegacyProjects();
    if (legacy.length > 0) {
      await db.projects.bulkPut(legacy);
      set({ projects: legacy });
    } else {
      /** First run: persist the seed defaults. */
      await db.projects.bulkPut(get().projects);
    }
    localStorage.removeItem('magy-projects-storage');
  },

  addProject: (name, emoji, color, deadline) => {
    const projects = [
      ...get().projects,
      {
        id: crypto.randomUUID(),
        name,
        emoji,
        color,
        deadline,
        isArchived: false,
        createdAt: new Date().toISOString(),
      },
    ];
    set({ projects });
    void db.projects.bulkPut(projects);
    toast.success(useI18nStore.getState().t('toast.projectCreated'));
  },

  updateProject: (id, updates) => {
    const projects = get().projects.map((project) =>
      project.id === id ? { ...project, ...updates } : project
    );
    set({ projects });
    void db.projects.bulkPut(projects);
    toast.success(useI18nStore.getState().t('toast.projectUpdated'));
  },

  deleteProject: (id) => {
    const projects = get().projects.filter((project) => project.id !== id);
    set({ projects });
    // Remove from IndexedDB too — bulkPut only adds/updates, it never deletes.
    void db.projects.delete(id);
    void db.projects.bulkPut(projects);
    /** Detach the project's tasks so they are not left orphaned. */
    useTaskStore.getState().unlinkProject(id);
    toast.success(useI18nStore.getState().t('toast.projectDeleted'));
  },

  toggleArchive: (id) => {
    const target = get().projects.find((project) => project.id === id);
    if (!target) return;
    const archived = !target.isArchived;
    const projects = get().projects.map((project) =>
      project.id === id ? { ...project, isArchived: archived } : project
    );
    set({ projects });
    void db.projects.bulkPut(projects);
    // The project's tasks follow it: archiving hides them everywhere,
    // unarchiving restores them all back.
    const taskIds = useTaskStore
      .getState()
      .tasks.filter((task) => getTaskProjectIds(task).includes(id))
      .map((task) => task.id);
    const taskStore = useTaskStore.getState();
    if (archived) {
      taskStore.archiveAll(taskIds);
      toast.success(useI18nStore.getState().t('toast.projectArchived'));
    } else {
      taskStore.unarchiveAll(taskIds);
      toast.success(useI18nStore.getState().t('toast.projectUnarchived'));
    }
  },
}));
