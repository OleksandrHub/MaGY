import React, { useState } from 'react';
import type { HabitFormulaType, HabitRule } from '../types';
import { HABIT_FORMULA_OPTIONS, WEEKDAY_LABELS } from '../habitRule';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/**
 * Керований числовий інпут із локальним текстовим станом: дозволяє очистити
 * поле під час вводу, не стрибаючи назад до попереднього значення.
 */
const DraftNumberInput: React.FC<{
  value: number;
  min: number;
  max: number;
  className?: string;
  onChange: (value: number) => void;
}> = ({ value, min, max, className, onChange }) => {
  const [draft, setDraft] = useState(String(value));
  const [prevValue, setPrevValue] = useState(value);

  // Синхронізація draft-стану, коли значення змінюється ззовні (патерн «adjusting state during render»)
  if (prevValue !== value) {
    setPrevValue(value);
    setDraft(String(value));
  }

  return (
    <Input
      type="number"
      min={min}
      max={max}
      value={draft}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        if (raw === '') return;
        const num = Number(raw);
        if (Number.isNaN(num)) return;
        onChange(Math.min(max, Math.max(min, Math.floor(num))));
      }}
      onBlur={() => {
        if (draft === '') setDraft(String(value));
      }}
      className={className}
    />
  );
};

interface HabitRuleFieldProps {
  habitRule: HabitRule | undefined;
  onChange: (rule: HabitRule | undefined) => void;
}

export const HabitRuleField: React.FC<HabitRuleFieldProps> = ({ habitRule, onChange }) => {
  const handleFormulaTypeChange = (value: HabitFormulaType) => {
    if (value === 'EVERY_N_DAYS') onChange({ formulaType: value, intervalValue: 1 });
    else if (value === 'PROGRESSIVE_2N') onChange({ formulaType: value });
    else if (value === 'WEEKDAYS') onChange({ formulaType: value, selectedWeekdays: [] });
    else if (value === 'MONTHLY') onChange({ formulaType: value, dayOfMonth: 1 });
  };

  const toggleWeekday = (day: number) => {
    if (!habitRule || habitRule.formulaType !== 'WEEKDAYS') return;
    const current = habitRule.selectedWeekdays ?? [];
    const next = current.includes(day)
      ? current.filter((d) => d !== day)
      : [...current, day].sort((a, b) => a - b);
    onChange({ ...habitRule, selectedWeekdays: next });
  };

  const noWeekdays =
    habitRule?.formulaType === 'WEEKDAYS' && (habitRule.selectedWeekdays ?? []).length === 0;

  return (
    <div>
      <label className="text-xs text-magy-muted mb-1 block">Формула повторення (Habit)</label>
      <select
        value={habitRule?.formulaType ?? ''}
        onChange={(e) =>
          e.target.value === ''
            ? onChange(undefined)
            : handleFormulaTypeChange(e.target.value as HabitFormulaType)
        }
        className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
      >
        <option value="">Без формули</option>
        {HABIT_FORMULA_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {habitRule?.formulaType === 'EVERY_N_DAYS' && (
        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs text-magy-muted">Кожні</span>
          <DraftNumberInput
            value={habitRule.intervalValue ?? 1}
            min={1}
            max={365}
            onChange={(value) => onChange({ ...habitRule, intervalValue: value })}
            className="w-20 bg-magy-surface-2 border-magy-border text-magy-text text-sm text-center"
          />
          <span className="text-xs text-magy-muted">
            днів <span className="text-magy-muted">(n + X)</span>
          </span>
        </div>
      )}

      {habitRule?.formulaType === 'PROGRESSIVE_2N' && (
        <p className="mt-2 text-[11px] text-magy-muted">
          Інтервал подвоюється після кожного виконання: через 1, 2, 4, 8 днів…
        </p>
      )}

      {habitRule?.formulaType === 'WEEKDAYS' && (
        <div className="mt-2">
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAY_LABELS.map((weekday) => {
              const active = (habitRule.selectedWeekdays ?? []).includes(weekday.value);
              return (
                <button
                  key={weekday.value}
                  type="button"
                  onClick={() => toggleWeekday(weekday.value)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer border',
                    active
                      ? 'bg-magy-lime-primary text-magy-dark-bg border-magy-lime-primary'
                      : 'bg-magy-surface-2 text-magy-muted border-magy-border hover:text-magy-text'
                  )}
                >
                  {weekday.short}
                </button>
              );
            })}
          </div>
          {noWeekdays && (
            <p className="mt-1.5 text-[11px] text-magy-error-text">Оберіть хоча б один день тижня</p>
          )}
        </div>
      )}

      {habitRule?.formulaType === 'MONTHLY' && (
        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs text-magy-muted">Щомісяця</span>
          <DraftNumberInput
            value={habitRule.dayOfMonth ?? 1}
            min={1}
            max={31}
            onChange={(value) => onChange({ ...habitRule, dayOfMonth: value })}
            className="w-20 bg-magy-surface-2 border-magy-border text-magy-text text-sm text-center"
          />
          <span className="text-xs text-magy-muted">числа</span>
        </div>
      )}
    </div>
  );
};
