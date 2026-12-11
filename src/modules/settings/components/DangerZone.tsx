import { TriangleAlertIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';

interface DangerZoneProps {
  children: React.ReactNode;
}

export const DangerZone: React.FC<DangerZoneProps> = ({ children }) => {
  const t = useT();

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-magy-error/40 bg-magy-error/5 p-4">
      <h3 className="flex items-center gap-2 text-sm font-heading text-magy-error-text">
        <TriangleAlertIcon className="size-4" />
        {t('settings.danger.title')}
      </h3>
      {children}
    </section>
  );
};
