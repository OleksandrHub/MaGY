export interface ModuleConfig {
  tasks: boolean;       // Tasks & subtasks
  projects: boolean;    // Projects
  dashboard: boolean;   // Dashboard
  pomodoro: boolean;    // Pomodoro timer
  calendar: boolean;    // Calendar
  notes: boolean;       // Notes
  goals: boolean;       // Goals
  budget: boolean;      // Budget & taxes
  analytics: boolean;   // Analytics
  blog: boolean;        // Blog & guides
}

export type ModuleKey = keyof ModuleConfig;