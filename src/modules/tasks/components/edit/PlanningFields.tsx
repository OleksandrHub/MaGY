import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import type { TimeBlock } from '../../types';
import { TimeBlocksField } from '../TimeBlocksField';

interface PlanningFieldsProps {
  estimatedMinutes?: number;
  timeBlocks: TimeBlock[];
  onEstimateChange: (minutes?: number) => void;
  onBlocksChange: (blocks: TimeBlock[]) => void;
  isRest: boolean;
  onRestChange: (isRest: boolean) => void;
}

export const PlanningFields: React.FC<PlanningFieldsProps> = ({
  estimatedMinutes,
  timeBlocks,
  onEstimateChange,
  onBlocksChange,
  isRest,
  onRestChange,
}) => {
  const t = useT();

  return (
    <>
      <div>
        <label className="text-xs text-magy-muted mb-1 block">{t('edit.durationLabel')}</label>
        <Input
          type="number"
          min={1}
          value={estimatedMinutes ?? ''}
          onChange={(event) => onEstimateChange(event.target.value === '' ? undefined : Number(event.target.value))}
          placeholder="60"
          className="bg-magy-surface border-magy-border text-magy-text text-sm"
        />
      </div>
      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className="flex flex-col text-xs text-magy-muted">
          <span className="text-sm text-magy-text">{t('schedule.targets.rest')}</span>
          <span>{t('schedule.targets.restHint')}</span>
        </span>
        <Switch checked={isRest} onCheckedChange={onRestChange} />
      </label>
      <TimeBlocksField blocks={timeBlocks} onChange={onBlocksChange} estimatedMinutes={estimatedMinutes} />
    </>
  );
};
