import React from 'react';
import { useT } from '@/i18n/useI18nStore';
import { ArrowRightIcon, XIcon } from 'lucide-react';

interface GuidedTipProps {
  /** i18n key of the tip text. */
  messageKey: string;
  /** Called when the user rotates to the next tip. */
  onNext?: () => void;
  /** Called when the user dismisses the banner. */
  onDismiss: () => void;
}

/**
 * The guided-mode hint banner shown at the top of modules when the user is in
 * Beginner mode. Shared by Tasks and Projects so the styling stays identical.
 */
export const GuidedTip: React.FC<GuidedTipProps> = ({ messageKey, onNext, onDismiss }) => {
  const t = useT();
  return (
    <div className="mb-4 p-3 bg-magy-surface-2 border border-magy-border rounded-lg text-xs text-magy-muted flex items-center justify-between gap-2">
      <span>💡 {t(messageKey)}</span>
      <div className="flex items-center gap-1 shrink-0">
        {onNext && (
          <button
            type="button"
            onClick={onNext}
            aria-label={t('tasks.tip.next')}
            title={t('tasks.tip.next')}
            className="cursor-pointer p-1 text-magy-muted hover:text-magy-lime-text"
          >
            <ArrowRightIcon size={14} />
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('tasks.tip.dismiss')}
          title={t('tasks.tip.dismiss')}
          className="cursor-pointer p-1 text-magy-muted hover:text-magy-text"
        >
          <XIcon size={14} />
        </button>
      </div>
    </div>
  );
};
