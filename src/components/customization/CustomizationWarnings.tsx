import { TriangleAlertIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import type { CustomizationWarning } from '@/types/customization';

interface CustomizationWarningsProps {
  warnings: readonly CustomizationWarning[];
}

export const CustomizationWarnings: React.FC<CustomizationWarningsProps> = ({ warnings }) => {
  const t = useT();

  if (warnings.length === 0) return null;

  return (
    <ul role="status" className="list-none p-0 m-0 flex flex-col gap-2">
      {warnings.map((warning) => (
        <li
          key={warning.messageKey}
          className="flex items-start gap-2 rounded-lg border border-magy-warning/40 bg-magy-warning/10 px-3 py-2 text-xs text-magy-warning-text"
        >
          <TriangleAlertIcon className="size-4 shrink-0 mt-px" />
          <span>{t(warning.messageKey)}</span>
        </li>
      ))}
    </ul>
  );
};
