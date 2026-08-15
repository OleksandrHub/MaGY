export type TaskType = 'ONE_TIME' | 'EVENT_TRIGGERED' | 'HABIT';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export type HabitFormulaType = 'EVERY_N_DAYS' | 'PROGRESSIVE_2N' | 'WEEKDAYS' | 'MONTHLY';

export interface HabitRule {
  formulaType: HabitFormulaType;
  /** X для n + X (наприклад, 3 дні). Використовується для EVERY_N_DAYS. */
  intervalValue?: number;
  /** [1, 3, 5] для Пн, Ср, Пт (1 = Понеділок ... 7 = Неділя). */
  selectedWeekdays?: number[];
  /** 1-31 для щомісячних. */
  dayOfMonth?: number;
}

export interface Subtask {
  id: string;
  title: string;
  isCompleted: boolean;
  order: number;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  type: TaskType;
  priority: TaskPriority;
  projectId?: string;
  /** ISO рядок YYYY-MM-DD. Якщо undefined — потрапляє в «Незаплановані». */
  dueDate?: string;
  /** Налаштування формули повторення для HABIT. */
  habitRule?: HabitRule;
  /** Лічильник виконань (потрібен для прогресивної формули 2n). */
  completionCount?: number;
  isCompleted: boolean;
  subtasks: Subtask[];
  postponeCount: number;
  createdAt: string;
}
