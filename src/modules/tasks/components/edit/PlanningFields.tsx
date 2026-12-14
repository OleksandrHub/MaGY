import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import type { TimeBlock } from '../../types';
import { TimeBlocksField } from '../TimeBlocksField';

interface PlanningFieldsProps {
  estimatedMinutes?: number;
  timeBlocks: TimeBlock[];
  onEstimateChange: (minutes?: number) => void;
  onBlocksChange: (blocks: TimeBlock[]) => void;
}

export const PlanningFields: React.FC<PlanningFieldsProps> = ({
  estimatedMinutes,
  timeBlocks,
  onEstimateChange,
  onBlocksChange,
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
      <TimeBlocksField blocks={timeBlocks} onChange={onBlocksChange} estimatedMinutes={estimatedMinutes} />
    </>
  );
};
