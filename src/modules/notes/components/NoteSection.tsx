import { useT } from '@/i18n/useI18nStore';
import type { NoteSectionProps } from '../types';

// #region Component

export const NoteSection: React.FC<NoteSectionProps> = ({ titleKey, count, children }) => {
  const t = useT();

  return (
    <section className="mb-6">
      <div className="flex items-center gap-2 mb-2">
        <h3 className="text-xs uppercase tracking-wide text-magy-muted font-bold">
          {t(titleKey)}
        </h3>
        <span className="text-xs text-magy-muted">{count}</span>
        <div className="h-px flex-1 bg-magy-border" />
      </div>
      {children}
    </section>
  );
};

// #endregion
