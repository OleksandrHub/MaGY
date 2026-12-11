import { useT } from '@/i18n/useI18nStore';
import { CustomizationPopover } from '@/components/customization/CustomizationPopover';
import { Card, CardContent } from '@/components/ui/card';
import { SLEEP_CUSTOMIZATION } from './customization';
import { SleepWidget } from './components/SleepWidget';

export const SleepModule: React.FC = () => {
  const t = useT();

  return (
    <div className="font-body max-w-xl">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('sleep.title')}</h2>
        <CustomizationPopover schema={SLEEP_CUSTOMIZATION} />
      </div>
      <Card className="bg-magy-surface border border-magy-border text-magy-text">
        <CardContent className="pt-6">
          <SleepWidget />
        </CardContent>
      </Card>
    </div>
  );
};
