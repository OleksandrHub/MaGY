import { create } from 'zustand';

// #region Types

interface AdminAccessState {
  canView: boolean;
  setCanView: (canView: boolean) => void;
}

// #endregion

// #region Store

export const useAdminAccessStore = create<AdminAccessState>((set) => ({
  canView: false,
  setCanView: (canView) => set({ canView }),
}));

// #endregion
