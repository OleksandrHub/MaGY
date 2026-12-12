import { useSettingsStore } from '../store/useSettingsStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { HabitMigrationSection } from './HabitMigrationSection';
import { CARD_CLASS, INPUT_CLASS, SETTINGS_LIMITS } from '../types';

// #region Component

export const HabitsCard: React.FC = () => {
  const t = useT();
  const compactHistoryDays = useSettingsStore((state) => state.compactHistoryDays);
  const setCompactHistoryDays = useSettingsStore((state) => state.setCompactHistoryDays);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-violet-text">
          {t('settings.habits.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-xs text-magy-muted">{t('settings.habits.description')}</p>

        <div>
          <label className="text-xs text-magy-muted mb-1 block">
            {t('settings.habits.compactLabel')}
          </label>
          <DraftNumberInput
            value={compactHistoryDays}
            min={SETTINGS_LIMITS.compactHistoryMin}
            max={SETTINGS_LIMITS.compactHistoryMax}
            onChange={(value) => {
              setCompactHistoryDays(value);
              useTaskStore.getState().rebalanceSeries();
            }}
            className={`${INPUT_CLASS} w-24`}
          />
          <p className="text-xs text-magy-muted mt-1">{t('settings.habits.compactHint')}</p>
        </div>

        <HabitMigrationSection />
      </CardContent>
    </Card>
  );
};

// #endregion
