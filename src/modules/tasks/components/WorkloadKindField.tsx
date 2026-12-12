import { useT } from '@/i18n/useI18nStore';
import { Switch } from '@/components/ui/switch';

interface WorkloadKindFieldProps {
  isRest: boolean;
  onChange: (isRest: boolean) => void;
}

export const WorkloadKindField: React.FC<WorkloadKindFieldProps> = ({ isRest, onChange }) => {
  const t = useT();

  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer">
      <span className="flex flex-col">
        <span className="text-sm text-magy-text">{t('task.workload.label')}</span>
        <span className="text-[0.6875rem] text-magy-muted/80">{t('task.workload.hint')}</span>
      </span>
      <Switch checked={isRest} onCheckedChange={onChange} />
    </label>
  );
};
