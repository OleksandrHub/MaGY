import { useT } from '@/i18n/useI18nStore';
import { SegmentedControl } from '@/components/SegmentedControl';
import { IMPORTANCE_LABEL_KEY, IMPORTANCE_LEVELS, NO_IMPORTANCE } from '../importance';
import type { Importance } from '../importance';

interface ImportanceFieldProps {
  value: Importance;
  onChange: (importance: Importance) => void;
}

export const ImportanceField: React.FC<ImportanceFieldProps> = ({ value, onChange }) => {
  const t = useT();

  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-magy-muted">{t('importance.label')}</label>
      <SegmentedControl
        label={t('importance.label')}
        options={IMPORTANCE_LEVELS.map((level) => ({ value: String(level), label: level === NO_IMPORTANCE ? '—' : String(level) }))}
        value={String(value)}
        onChange={(level) => onChange(Number(level) as Importance)}
        className="self-start"
      />
      <span className="text-xs text-magy-muted">{t(IMPORTANCE_LABEL_KEY[value])}</span>
    </div>
  );
};
