import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { todayDateString } from '@/modules/tasks/dateUtils';
import { NO_SEGMENTS } from '../types';
import { useSleepStore } from '../store/useSleepStore';
import { summarizeNight } from '../utils';
import { SleepNightSummary } from './SleepNightSummary';

interface SleepMiniWidgetProps {
  onOpen: () => void;
}

export const SleepMiniWidget: React.FC<SleepMiniWidgetProps> = ({ onOpen }) => {
  const t = useT();
  const norm = useSleepStore((state) => state.norm);
  const segments = useSleepStore((state) => state.log[todayDateString()] ?? NO_SEGMENTS);

  const isLogged = segments.length > 0;

  return (
    <div className="flex flex-col gap-2">
      {isLogged ? (
        <SleepNightSummary summary={summarizeNight(segments, norm)} showAwakenings={false} />
      ) : (
        <p className="text-sm text-magy-muted">{t('sleep.notLogged')}</p>
      )}
      <Button variant="ghost" size="sm" onClick={onOpen} className="self-start text-magy-lime-text hover:text-magy-lime-text">
        {t('sleep.open')}
      </Button>
    </div>
  );
};
