import React from 'react';
import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';

export interface SegmentedOption<T extends string> {
  value: T;
  labelKey: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  // Active-tab classes; defaults to the lime highlight used across the app.
  activeClassName?: string;
  size?: 'xs' | 'sm';
  stretch?: boolean;
}

// A pill-style segmented control (rounded group of toggle buttons). Used for
// both the calendar view switcher (month/week/day) and the retrospective
// filter (all/archive/habits), which share identical markup.
export const SegmentedControl = <T extends string>({
  options,
  value,
  onChange,
  activeClassName = 'bg-magy-lime-primary! text-magy-dark-bg!',
  size = 'sm',
  stretch = false,
}: SegmentedControlProps<T>): React.ReactElement => {
  const t = useT();
  return (
    <div className={cn('flex rounded-lg overflow-hidden border border-magy-border', stretch && 'w-full')}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'font-bold transition-colors cursor-pointer',
            stretch && 'flex-1',
            size === 'xs' ? 'px-3 py-1.5 text-xs' : 'px-3 py-1.5 text-sm',
            value === option.value
              ? activeClassName
              : 'bg-magy-surface text-magy-muted hover:text-magy-text'
          )}
        >
          {t(option.labelKey)}
        </button>
      ))}
    </div>
  );
};
