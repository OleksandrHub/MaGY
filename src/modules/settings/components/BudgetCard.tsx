import { useSettingsStore } from '../store/useSettingsStore';
import { WEEKDAY_KEYS, SETTINGS_LIMITS } from '../types';
import type { WeekdayKey } from '../types';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Switch } from '@/components/ui/switch';
import { CARD_CLASS, INPUT_CLASS } from '../types';

// #region Component

export const BudgetCard: React.FC = () => {
  const t = useT();
  const dayCapacity = useSettingsStore((state) => state.dayCapacity);
  const setDayCapacity = useSettingsStore((state) => state.setDayCapacity);
  const timeBudgetEnabled = useSettingsStore((state) => state.timeBudgetEnabled);
  const setTimeBudgetEnabled = useSettingsStore((state) => state.setTimeBudgetEnabled);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text">
          {t('settings.budget.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-magy-text">
            {t('settings.budget.enabled')}
          </span>
          <Switch
            checked={timeBudgetEnabled}
            onCheckedChange={setTimeBudgetEnabled}
          />
        </div>

        <p className="text-xs text-magy-muted">{t('settings.budget.description')}</p>

        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-[3.5rem_1fr_1fr] gap-2 items-center text-[10px] uppercase text-magy-muted">
            <span />
            <span>{t('settings.budget.sleep')}</span>
            <span>{t('settings.budget.routine')}</span>
          </div>
          {WEEKDAY_KEYS.map((day: WeekdayKey) => (
            <div
              key={day}
              className="grid grid-cols-[3.5rem_1fr_1fr] gap-2 items-center"
            >
              <span className="text-xs text-magy-text">{t(`weekday.${day}`)}</span>
              <DraftNumberInput
                value={dayCapacity[day].sleepHours}
                min={SETTINGS_LIMITS.dayHoursMin}
                max={SETTINGS_LIMITS.dayHoursMax}
                onChange={(value) =>
                  setDayCapacity(day, {
                    ...dayCapacity[day],
                    sleepHours: value,
                  })
                }
                className={`${INPUT_CLASS} h-8 text-sm`}
              />
              <DraftNumberInput
                value={dayCapacity[day].routineHours}
                min={SETTINGS_LIMITS.dayHoursMin}
                max={SETTINGS_LIMITS.dayHoursMax}
                onChange={(value) =>
                  setDayCapacity(day, {
                    ...dayCapacity[day],
                    routineHours: value,
                  })
                }
                className={`${INPUT_CLASS} h-8 text-sm`}
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

// #endregion
