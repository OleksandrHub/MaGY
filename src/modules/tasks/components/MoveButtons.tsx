import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';

interface MoveButtonsProps {
  title: string;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

const BUTTON_CLASS = 'text-magy-muted hover:text-magy-lime-text disabled:opacity-30';

export const MoveButtons: React.FC<MoveButtonsProps> = ({ title, isFirst, isLast, onMoveUp, onMoveDown }) => {
  const t = useT();

  return (
    <div className="flex shrink-0 items-center">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={isFirst}
        onClick={onMoveUp}
        aria-label={t('task.subtask.moveUp.aria', { title })}
        className={BUTTON_CLASS}
      >
        <ArrowUpIcon />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={isLast}
        onClick={onMoveDown}
        aria-label={t('task.subtask.moveDown.aria', { title })}
        className={BUTTON_CLASS}
      >
        <ArrowDownIcon />
      </Button>
    </div>
  );
};
