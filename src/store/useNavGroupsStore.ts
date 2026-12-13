import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { NavGroupsState } from '@/components/layout/types';
import { DEFAULT_COLLAPSED_NAV_GROUPS, DEFAULT_NAV_GROUPS, NAV_GROUPS_STORAGE_KEY } from '@/components/layout/types';

// #region Store

export const useNavGroupsStore = create<NavGroupsState>()(
  persist(
    (set) => ({
      groups: DEFAULT_NAV_GROUPS,
      collapsed: DEFAULT_COLLAPSED_NAV_GROUPS,

      addGroup: (title) =>
        set((state) => ({ groups: [...state.groups, { id: crypto.randomUUID(), title, views: [] }] })),

      renameGroup: (groupId, title) =>
        set((state) => ({
          groups: state.groups.map((group) => (group.id === groupId ? { ...group, title } : group)),
        })),

      removeGroup: (groupId) =>
        set((state) => ({
          groups: state.groups.filter((group) => group.id !== groupId),
          collapsed: state.collapsed.filter((id) => id !== groupId),
        })),

      moveItem: (view, groupId, beforeView) =>
        set((state) => ({
          groups: state.groups.map((group) => {
            const views = group.views.filter((v) => v !== view);
            if (group.id !== groupId) return { ...group, views };
            const index = beforeView ? views.indexOf(beforeView) : -1;
            views.splice(index === -1 ? views.length : index, 0, view);
            return { ...group, views };
          }),
        })),

      moveGroup: (groupId, beforeGroupId) =>
        set((state) => {
          const moved = state.groups.find((group) => group.id === groupId);
          if (!moved) return state;
          const groups = state.groups.filter((group) => group.id !== groupId);
          const index = groups.findIndex((group) => group.id === beforeGroupId);
          groups.splice(index === -1 ? groups.length : index, 0, moved);
          return { groups };
        }),

      toggleCollapsed: (groupId) =>
        set((state) => ({
          collapsed: state.collapsed.includes(groupId)
            ? state.collapsed.filter((id) => id !== groupId)
            : [...state.collapsed, groupId],
        })),
    }),
    {
      name: NAV_GROUPS_STORAGE_KEY,
      partialize: (state) => ({ groups: state.groups, collapsed: state.collapsed }),
    }
  )
);

// #endregion
