import { useState } from 'react';
import { MoonIcon, XIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { useCustomization } from '@/hooks/useCustomization';
import { useModuleStore } from '@/store/useModulesStore';
import { Button } from '@/components/ui/button';
import { formatDuration } from '@/utils/duration';
import { todayDateString } from '@/modules/tasks/dateUtils';
import { SLEEP_CUSTOMIZATION } from '../customization';
import { useSleepStore } from '../store/useSleepStore';
import { NO_SEGMENTS, SleepTone } from '../types';
import { summarizeNight } from '../utils';

export const SleepDayHint: React.FC = () => {
  const t = useT();
  const isModuleOn = useModuleStore((state) => state.modules.sleep);
  const norm = useSleepStore((state) => state.norm);
  const segments = useSleepStore((state) => state.log[todayDateString()] ?? NO_SEGMENTS);
  const { values } = useCustomization(SLEEP_CUSTOMIZATION);
  const [isDismissed, setIsDismissed] = useState(false);

  const night = summarizeNight(segments, norm);
  const isShortNight = segments.length > 0 && night.tone !== SleepTone.Good;

  if (!isModuleOn || !values.dayHint || isDismissed || !isShortNight) return null;

  const missing = formatDuration(-night.deviationMinutes);

  return (
    <div className="mb-4 flex items-start gap-3 rounded-xl border border-magy-violet-primary/30 bg-magy-violet-primary/10 px-4 py-3 text-sm">
      <MoonIcon className="mt-0.5 size-4 shrink-0 text-magy-violet-text" />
      <p className="flex-1 text-magy-text">
        {night.tone === SleepTone.Poor
          ? t('sleep.hint.poor', { time: missing })
          : t('sleep.hint.slight', { time: missing })}
      </p>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={() => setIsDismissed(true)}
        aria-label={t('sleep.hint.dismiss')}
        className="text-magy-muted hover:text-magy-text"
      >
        <XIcon className="size-3.5" />
      </Button>
    </div>
  );
};
