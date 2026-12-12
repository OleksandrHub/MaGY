import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { formatDuration } from '@/utils/duration';
import type { AutoPlanResult } from '../types';
import { slotWorkMinutes } from '../utils';

interface AutoPlanBarProps {
  result: AutoPlanResult;
  titleOf: (taskId: string) => string;
  onAccept: () => void;
  onCancel: () => void;
}

export const AutoPlanBar: React.FC<AutoPlanBarProps> = ({ result, titleOf, onAccept, onCancel }) => {
  const t = useT();
  const totalMinutes = result.proposals.reduce((sum, proposal) => sum + slotWorkMinutes(proposal), 0);
  const missing = [...result.unplaced, ...result.unfilled];

  return (
    <div className="mb-3 flex shrink-0 flex-wrap items-center gap-3 rounded-xl border border-magy-violet-primary/50 bg-magy-violet-primary/10 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-semibold text-magy-text">
          {result.proposals.length > 0
            ? t('schedule.autoPlan.preview', { n: result.proposals.length, time: formatDuration(totalMinutes) })
            : t('schedule.autoPlan.empty')}
        </p>
        {result.proposals.length > 0 && <p className="text-xs text-magy-muted">{t('schedule.autoPlan.previewHint')}</p>}
        {missing.length > 0 && (
          <p className="text-xs text-magy-warning-text">
            {t('schedule.autoPlan.missing', {
              list: missing.map((item) => `${titleOf(item.taskId)} (${formatDuration(item.minutes)})`).join(', '),
            })}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={onCancel} className="text-magy-muted">
          {t('slot.cancel')}
        </Button>
        <Button onClick={onAccept} disabled={result.proposals.length === 0}>
          {t('schedule.autoPlan.accept')}
        </Button>
      </div>
    </div>
  );
};
