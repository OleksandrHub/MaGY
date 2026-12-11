import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';

interface SleepDayNavProps {
  label: string;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export const SleepDayNav: React.FC<SleepDayNavProps> = ({ label, canGoNext, onPrevious, onNext }) => {
  const t = useT();

  return (
    <div className="flex items-center justify-between gap-2">
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onPrevious}
        aria-label={t('sleep.previousDay')}
        className="text-magy-muted hover:text-magy-lime-text"
      >
        <ChevronLeftIcon className="size-4" />
      </Button>
      <span className="text-sm font-bold text-magy-text">{label}</span>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onNext}
        disabled={!canGoNext}
        aria-label={t('sleep.nextDay')}
        className="text-magy-muted hover:text-magy-lime-text"
      >
        <ChevronRightIcon className="size-4" />
      </Button>
    </div>
  );
};
