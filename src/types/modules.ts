export interface ModuleConfig {
  tasks: boolean;       // Задачі та підзадачі
  projects: boolean;    // Проєкти
  dashboard: boolean;   // Дашборд
  pomodoro: boolean;    // Помодоро-таймер
  calendar: boolean;    // Календар
  notes: boolean;       // Нотатки
  goals: boolean;       // Цілі
  budget: boolean;      // Бюджет та податки
  analytics: boolean;   // Аналітика
  blog: boolean;        // Блог та гайди
}

export type ModuleKey = keyof ModuleConfig;