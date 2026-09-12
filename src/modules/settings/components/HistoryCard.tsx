import { useSettingsStore } from '../store/useSettingsStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { CARD_CLASS } from '../constants';

/** 📜 History & Archive: keep history toggle + manual cleanup. */
export const HistoryCard: React.FC = () => {
  const t = useT();
  const keepHistory = useSettingsStore((state) => state.keepHistory);
  const setKeepHistory = useSettingsStore((state) => state.setKeepHistory);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text">
          {t('settings.history.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-xs text-magy-muted">{t('settings.history.description')}</p>

        <div className="flex items-center justify-between">
          <span className="text-sm text-magy-text">
            {t('settings.history.keepHistory')}
          </span>
          <Switch
            checked={keepHistory}
            onCheckedChange={setKeepHistory}
          />
        </div>

        <Button
          onClick={useTaskStore.getState().clearHistory}
          className="bg-magy-warning! text-magy-dark-bg! hover:bg-yellow-400! font-bold self-start"
        >
          {t('settings.history.clear')}
        </Button>
      </CardContent>
    </Card>
  );
};
