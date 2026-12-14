import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { totalBlockMinutes } from '../../utils';
import type { TimeBlock } from '../../types';

interface OverloadNoticeProps {
  conflicts: TimeBlock[];
  addAnyway: () => void;
  moveToTomorrow: () => void;
  dismiss: () => void;
}

export const OverloadNotice: React.FC<OverloadNoticeProps> = ({ conflicts, addAnyway, moveToTomorrow, dismiss }) => {
  const t = useT();

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-magy-warning bg-magy-warning/10 px-5 py-3 text-xs text-magy-warning-text">
      <p className="mr-auto">
        <span className="font-bold">⚠️ {t('budget.softBarrier.title')}</span>{' '}
        {t('budget.softBarrier.overlap', { n: conflicts.length, time: totalBlockMinutes(conflicts) })}
      </p>
      <Button type="button" size="sm" onClick={addAnyway} className="bg-magy-warning! text-magy-dark-bg! font-bold">
        {t('budget.softBarrier.addAnyway')}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={moveToTomorrow} className="text-magy-warning-text">
        {t('budget.softBarrier.moveToTomorrow')}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={dismiss} className="text-magy-muted">
        {t('budget.softBarrier.cancel')}
      </Button>
    </div>
  );
};
