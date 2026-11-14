import React from 'react';
import { XIcon } from 'lucide-react';
import { useTaskStore } from '@/store/useTaskStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import type { Task } from '../../types';

// #region Component

// Suggests splitting a task that keeps getting postponed.
export const DecomposeHint: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const postponeThreshold = useSettingsStore((state) => state.postponeThreshold);
  const dismissDecomposeHint = useTaskStore((state) => state.dismissDecomposeHint);

  if (task.postponeCount < postponeThreshold || task.isCompleted || task.decomposeHintDismissed) {
    return null;
  }

  return (
    <div className="mt-4 p-3 bg-magy-warning/10 border border-magy-warning rounded-lg text-xs text-magy-warning-text">
      <div className="flex items-center justify-between gap-2">
        <span>{t('task.decompose.hint', { count: task.postponeCount })}</span>
        <button
          type="button"
          onClick={() => dismissDecomposeHint(task.id)}
          aria-label={t('task.decompose.dismiss')}
          className="shrink-0 cursor-pointer text-magy-muted hover:text-magy-text"
        >
          <XIcon size={14} />
        </button>
      </div>
      <div className="mt-2">
        <Button size="sm" className="bg-magy-warning! text-magy-dark-bg! font-bold hover:bg-yellow-400!">
          {t('task.decompose.button')}
        </Button>
      </div>
    </div>
  );
};

// #endregion
