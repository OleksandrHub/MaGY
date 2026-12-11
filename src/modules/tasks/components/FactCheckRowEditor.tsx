import { useT } from '@/i18n/useI18nStore';
import { TimeInput } from '@/components/TimeInput';
import { formatDuration } from '@/utils/duration';
import type { FactCheckRow } from '../types';
import { rowMinutes } from '../factCheck';

interface FactCheckRowEditorProps {
  row: FactCheckRow;
  onChange: (row: FactCheckRow) => void;
}

const INPUT_CLASS = 'w-20 h-8 text-center';

export const FactCheckRowEditor: React.FC<FactCheckRowEditorProps> = ({ row, onChange }) => {
  const t = useT();

  return (
    <div className="flex items-center gap-2 text-sm">
      <TimeInput
        value={row.start}
        onChange={(start) => start && onChange({ ...row, start })}
        aria-label={t('factCheck.start')}
        className={INPUT_CLASS}
      />
      <span className="text-magy-muted">–</span>
      <TimeInput
        value={row.end}
        onChange={(end) => end && onChange({ ...row, end })}
        aria-label={t('factCheck.end')}
        className={INPUT_CLASS}
      />
      <span className="text-xs text-magy-muted">{formatDuration(rowMinutes(row))}</span>
    </div>
  );
};
