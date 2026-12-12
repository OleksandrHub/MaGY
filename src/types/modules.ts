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
  reports: boolean;     // Reports
  blog: boolean;        // Blog & guides
  community: boolean;   // Community & friends
  support: boolean;     // Support & feedback
  sleep: boolean;
  schedule: boolean;
}

export type ModuleKey = keyof ModuleConfig;