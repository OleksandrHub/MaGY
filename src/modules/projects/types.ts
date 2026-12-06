export type ProjectColor = 'violet' | 'lime' | 'teal' | 'warning' | 'error';

export interface Project {
  id: string;
  name: string;
  emoji: string;
  color: ProjectColor;
  // ISO date string YYYY-MM-DD. Absent = unlimited project.
  deadline?: string;
  isArchived: boolean;
  createdAt: string;
  order?: number;
}

// #region Detail tabs

export type ProjectDetailTab = (typeof ProjectDetailTab)[keyof typeof ProjectDetailTab];

export const ProjectDetailTab = {
  Overview: 'overview',
  Tasks: 'tasks',
  Members: 'members',
  Chat: 'chat',
} as const;

// #endregion
