import React, { useState } from 'react';
import type { HabitFormulaType, HabitRule } from '../types';
import { HABIT_FORMULA_OPTIONS, WEEKDAY_LABELS, computeNextDueDate } from '../habitRule';
import { formatDateString, toDateString } from '../dateUtils';
import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const FORMULA_HINTS: Record<HabitFormulaType, string> = {
  EVERY_N_DAYS: 'habit.hint.everyNDays',
  PROGRESSIVE_2N: 'habit.hint.progressive',
  WEEKDAYS: 'habit.hint.weekdays',
  MONTHLY: 'habit.hint.monthly',
};

/**
 * Controlled numeric input backed by local draft state: the field can be
 * cleared while typing without snapping back to the previous value.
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

  /** Sync the draft when the value changes externally («adjusting state during render»). */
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
  const t = useT();

  /**
   * Live preview of the next occurrence for the currently selected formula.
   * completionCount = 0 shows the very first repetition after the first completion.
   */
  const nextDate = habitRule ? computeNextDueDate(habitRule, new Date(), 0) : undefined;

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
      <label className="text-xs text-magy-muted mb-1 block">{t('habit.formulaLabel')}</label>
      <select
        value={habitRule?.formulaType ?? ''}
        onChange={(e) =>
          e.target.value === ''
            ? onChange(undefined)
            : handleFormulaTypeChange(e.target.value as HabitFormulaType)
        }
        className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
      >
        <option value="">{t('habit.noFormula')}</option>
        {HABIT_FORMULA_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.labelKey)}
          </option>
        ))}
      </select>

      {habitRule?.formulaType === 'EVERY_N_DAYS' && (
        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs text-magy-muted">{t('habit.every')}</span>
          <DraftNumberInput
            value={habitRule.intervalValue ?? 1}
            min={1}
            max={365}
            onChange={(value) => onChange({ ...habitRule, intervalValue: value })}
            className="w-20 bg-magy-surface-2 border-magy-border text-magy-text text-sm text-center"
          />
          <span className="text-xs text-magy-muted">
            {t('habit.daysSuffix')}
          </span>
        </div>
      )}

      {habitRule && (
        <div className="mt-2 rounded-md border border-magy-border bg-magy-surface-2/50 p-2">
          <p className="text-[11px] text-magy-muted leading-relaxed">
            {t(FORMULA_HINTS[habitRule.formulaType])}
          </p>
          {nextDate && (
            <p className="mt-1 text-[11px] font-bold text-magy-teal-text">
              {t('habit.nextOccurrence')}: {formatDateString(toDateString(nextDate))}
            </p>
          )}
        </div>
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
                  {t(weekday.shortKey)}
                </button>
              );
            })}
          </div>
          {noWeekdays && (
            <p className="mt-1.5 text-[11px] text-magy-error-text">{t('habit.selectWeekdayError')}</p>
          )}
        </div>
      )}

      {habitRule?.formulaType === 'MONTHLY' && (
        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs text-magy-muted">{t('habit.formula.monthly')}</span>
          <DraftNumberInput
            value={habitRule.dayOfMonth ?? 1}
            min={1}
            max={31}
            onChange={(value) => onChange({ ...habitRule, dayOfMonth: value })}
            className="w-20 bg-magy-surface-2 border-magy-border text-magy-text text-sm text-center"
          />
          <span className="text-xs text-magy-muted">{t('habit.monthlyDay')}</span>
        </div>
      )}
    </div>
  );
};
