import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { PlayIcon, PauseIcon, RotateCcwIcon } from 'lucide-react';
import { MODE_BUTTON_CLASS } from '../types';
import type { TimerControlsProps } from '../types';

// #region Component

export const TimerControls: React.FC<TimerControlsProps> = ({
  mode,
  running,
  onStart,
  onPause,
  onReset,
}) => {
  const t = useT();

  return (
    <div className="mt-8 flex items-center gap-3">
      <Button
        onClick={running ? onPause : onStart}
        className={MODE_BUTTON_CLASS[mode]}
        aria-label={running ? t('pomodoro.pause') : t('pomodoro.start')}
      >
        {running ? <PauseIcon /> : <PlayIcon />}
        {running ? t('pomodoro.pause') : t('pomodoro.start')}
      </Button>
      <Button
        variant="ghost"
        onClick={onReset}
        aria-label={t('pomodoro.reset')}
        title={t('pomodoro.reset')}
        className="text-magy-muted hover:text-magy-text"
      >
        <RotateCcwIcon />
      </Button>
    </div>
  );
};

// #endregion
