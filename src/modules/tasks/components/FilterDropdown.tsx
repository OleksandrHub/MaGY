import React from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';

export interface FilterOption<T extends string> {
  value: T;
  /** Already-localized label rendered inside the menu. */
  label: React.ReactNode;
}

interface FilterDropdownProps<T extends string> {
  /** Trigger button text. */
  triggerLabel: React.ReactNode;
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Extra classNames for the dropdown content (e.g. max-height for long lists). */
  contentClassName?: string;
}

/**
 * The outline trigger + check-marked option menu used by the sort and project
 * filters in the Tasks module. Both lists shared the same markup before.
 */
export const FilterDropdown = <T extends string>({
  triggerLabel,
  options,
  value,
  onChange,
  contentClassName,
}: FilterDropdownProps<T>): React.ReactElement => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="bg-magy-surface border-magy-border text-magy-text font-body font-normal"
          >
            {triggerLabel}
            <ChevronDownIcon className="size-4" />
          </Button>
        }
      />
      <DropdownMenuContent
        className={cn('bg-magy-surface border border-magy-border text-magy-text', contentClassName)}
      >
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex items-center justify-between gap-2 cursor-pointer',
              value === option.value && 'font-bold text-magy-lime-text'
            )}
          >
            {option.label}
            {value === option.value && <CheckIcon className="size-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
