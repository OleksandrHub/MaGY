export type ProjectColor = 'violet' | 'lime' | 'teal' | 'warning' | 'error';

export interface Project {
  id: string;
  name: string;
  emoji: string;
  color: ProjectColor;
  /** ISO date string YYYY-MM-DD. Absent = unlimited project. */
  deadline?: string;
  isArchived: boolean;
  createdAt: string;
}
