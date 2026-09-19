import { useT } from '@/i18n/useI18nStore';
import { Checkbox } from '@/components/ui/checkbox';
import { formatDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { cn } from '@/lib/utils';
import type { MilestoneRowProps } from '../types';

// #region Component

export const MilestoneRow: React.FC<MilestoneRowProps> = ({ milestone, onToggle }) => {
  const t = useT();
  const isOverdue =
    !milestone.isCompleted &&
    milestone.targetDate !== undefined &&
    milestone.targetDate < todayDateString();

  return (
    <label className="flex items-start gap-2 text-xs cursor-pointer group">
      <Checkbox
        checked={milestone.isCompleted}
        onCheckedChange={() => onToggle(milestone.id)}
        aria-label={t('goals.milestone.toggleAria', { title: milestone.title })}
        className="mt-0.5 shrink-0"
      />
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'break-words',
            milestone.isCompleted
              ? 'text-magy-muted line-through'
              : 'text-magy-text group-hover:text-magy-lime-text'
          )}
        >
          {milestone.title}
        </span>
        {milestone.targetDate && (
          <span className={cn('ml-1.5', isOverdue ? 'text-magy-error-text' : 'text-magy-muted')}>
            {isOverdue ? '⚠️ ' : ''}
            {formatDateString(milestone.targetDate)}
          </span>
        )}
      </span>
    </label>
  );
};

// #endregion
