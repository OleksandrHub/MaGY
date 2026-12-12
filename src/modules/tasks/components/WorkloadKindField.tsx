import { useT } from '@/i18n/useI18nStore';
import { SegmentedControl } from '@/components/SegmentedControl';
import { WorkloadKind } from '../types';

interface WorkloadKindFieldProps {
  isRest: boolean;
  onChange: (isRest: boolean) => void;
}

export const WorkloadKindField: React.FC<WorkloadKindFieldProps> = ({ isRest, onChange }) => {
  const t = useT();

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex flex-col">
        <span className="text-xs text-magy-muted">{t('task.workload.label')}</span>
        <span className="text-[0.6875rem] text-magy-muted/80">{t('task.workload.hint')}</span>
      </div>
      <SegmentedControl
        label={t('task.workload.label')}
        options={[
          { value: WorkloadKind.Work, label: t('task.workload.work') },
          { value: WorkloadKind.Rest, label: t('task.workload.rest') },
        ]}
        value={isRest ? WorkloadKind.Rest : WorkloadKind.Work}
        onChange={(value) => onChange(value === WorkloadKind.Rest)}
      />
    </div>
  );
};
