import { create } from 'zustand';
import { toast } from 'sonner';
import { ProjectKind } from '../types';
import type { NamedProjectColor, Project, ProjectColor } from '../types';
import { isHexColor } from '@/utils/customization';
import { useI18nStore } from '@/i18n/useI18nStore';
import { useTaskStore } from '@/store/useTaskStore';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { db } from '@/lib/db';
import { MoveDirection } from '@/types/ordering';
import { moveItem } from '@/utils/ordering';

interface ProjectState {
  projects: Project[];
  // Loads projects from IndexedDB (migrating legacy localStorage on first run).
  init: () => Promise<void>;
  addProject: (
    name: string,
    emoji: string,
    color: ProjectColor,
    deadline?: string,
    weeklyTargetHours?: number,
    kind?: ProjectKind
  ) => void;
  updateProject: (id: string, updates: Partial<Pick<Project, 'name' | 'emoji' | 'color' | 'deadline' | 'weeklyTargetHours' | 'kind'>>) => void;
  deleteProject: (id: string) => void;
  toggleArchive: (id: string) => void;
  moveProject: (draggedId: string, targetId: string) => void;
  moveProjectStep: (id: string, direction: MoveDirection) => void;
}

// Hex per palette key — used for card accents and progress bars.
export const PROJECT_COLOR_HEX: Record<NamedProjectColor, string> = {
  violet: '#BF7CE8',
  lime: '#C7EA46',
  teal: '#1ABC9C',
  warning: '#FDE88A',
  error: '#FFCACA',
  sky: '#8CC8FF',
  orange: '#FFB878',
  rose: '#F79AC0',
  slate: '#A7AFBC',
};

export const projectColorHex = (color: ProjectColor | undefined): string => {
  if (color && color in PROJECT_COLOR_HEX) return PROJECT_COLOR_HEX[color as NamedProjectColor];
  return isHexColor(color) ? color : PROJECT_COLOR_HEX.violet;
};

// The five life-area categories created on first run.
const seedDefaults = (): Project[] => {
  const t = useI18nStore.getState().t;
  const now = new Date().toISOString();
  const seeds: Project[] = [
    { id: 'p-money', name: t('projects.defaults.money'), emoji: '💰', color: 'lime', isArchived: false, createdAt: now },
    { id: 'p-health', name: t('projects.defaults.health'), emoji: '🏥', color: 'teal', isArchived: false, createdAt: now },
    { id: 'p-growth', name: t('projects.defaults.growth'), emoji: '📚', color: 'violet', isArchived: false, createdAt: now },
    { id: 'p-rest', name: t('projects.defaults.rest'), emoji: '🌴', color: 'warning', isArchived: false, createdAt: now },
    { id: 'p-other', name: t('projects.defaults.other'), emoji: '📂', color: 'error', isArchived: false, createdAt: now },
  ];
  return seeds.map((project, index) => ({ ...project, kind: ProjectKind.Area, order: index }));
};

const normalizeOrder = (list: Project[]): Project[] =>
  list
    .map((project, index) => ({ project, index }))
    .sort(
      (a, b) =>
        (a.project.order ?? Number.MAX_SAFE_INTEGER) - (b.project.order ?? Number.MAX_SAFE_INTEGER) ||
        a.index - b.index
    )
    .map(({ project }, index) => ({ ...project, order: index }));

// Reads the pre-Dexie projects from localStorage (one-time migration).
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

// Project store backed by the Dexie `projects` table (see useTaskStore).
export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: seedDefaults(),

  init: async () => {
    const stored = await db.projects.toArray();
    if (stored.length > 0) {
      const projects = normalizeOrder(stored);
      set({ projects });
      const storedOrder = new Map(stored.map((project) => [project.id, project.order]));
      if (projects.some((project) => storedOrder.get(project.id) !== project.order)) {
        void db.projects.bulkPut(projects);
      }
      localStorage.removeItem('magy-projects-storage');
      return;
    }
    const legacy = readLegacyProjects();
    if (legacy.length > 0) {
      const projects = normalizeOrder(legacy);
      await db.projects.bulkPut(projects);
      set({ projects });
    } else {
      // First run: persist the seed defaults.
      await db.projects.bulkPut(get().projects);
    }
    localStorage.removeItem('magy-projects-storage');
  },

  addProject: (name, emoji, color, deadline, weeklyTargetHours, kind) => {
    const projects = [
      ...get().projects,
      {
        id: crypto.randomUUID(),
        name,
        emoji,
        color,
        deadline,
        weeklyTargetHours,
        kind,
        isArchived: false,
        createdAt: new Date().toISOString(),
        order: get().projects.length,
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
    // Detach the project's tasks so they are not left orphaned.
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

  moveProject: (draggedId, targetId) => {
    if (draggedId === targetId) return;
    const list = get().projects;
    const from = list.findIndex((project) => project.id === draggedId);
    const to = list.findIndex((project) => project.id === targetId);
    if (from < 0 || to < 0 || list[from].isArchived !== list[to].isArchived) return;
    const projects = moveItem(list, from, to).map((project, index) => ({ ...project, order: index }));
    set({ projects });
    void db.projects.bulkPut(projects);
  },

  moveProjectStep: (id, direction) => {
    const list = get().projects;
    const index = list.findIndex((project) => project.id === id);
    if (index < 0) return;
    const step = direction === MoveDirection.Up ? -1 : 1;
    for (let i = index + step; i >= 0 && i < list.length; i += step) {
      if (list[i].isArchived === list[index].isArchived) {
        get().moveProject(id, list[i].id);
        return;
      }
    }
  },
}));
