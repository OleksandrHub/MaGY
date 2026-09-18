import { useSettingsStore } from '../store/useSettingsStore';
import { UserLevel } from '../types';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { USER_LEVELS, CARD_CLASS, INPUT_CLASS, SETTINGS_LIMITS } from '../types';

// #region Component

export const TasksCard: React.FC = () => {
  const t = useT();
  const postponeThreshold = useSettingsStore((state) => state.postponeThreshold);
  const setPostponeThreshold = useSettingsStore((state) => state.setPostponeThreshold);
  const autoArchiveCompleted = useSettingsStore((state) => state.autoArchiveCompleted);
  const toggleAutoArchive = useSettingsStore((state) => state.toggleAutoArchive);
  const userLevel = useSettingsStore((state) => state.userLevel);
  const setUserLevel = useSettingsStore((state) => state.setUserLevel);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text">
          {t('settings.tasks.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <label className="text-xs text-magy-muted mb-1 block">
            {t('settings.tasks.thresholdLabel')}
          </label>
          <DraftNumberInput
            value={postponeThreshold}
            min={SETTINGS_LIMITS.postponeMin}
            max={SETTINGS_LIMITS.postponeMax}
            onChange={setPostponeThreshold}
            className={`${INPUT_CLASS} w-24`}
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-magy-text">
            {t('settings.tasks.autoArchive')}
          </span>
          <Switch
            checked={autoArchiveCompleted}
            onCheckedChange={toggleAutoArchive}
          />
        </div>

        <div>
          <label className="text-xs text-magy-muted mb-2 block">
            {t('settings.tasks.levelLabel')}
          </label>
          <RadioGroup
            value={userLevel}
            onValueChange={(value) => setUserLevel(value as UserLevel)}
            className="flex flex-col gap-3"
          >
            {USER_LEVELS.map((lvl) => (
              <label
                key={lvl.value}
                htmlFor={`level-${lvl.value}`}
                className="flex items-center gap-3 cursor-pointer"
              >
                <RadioGroupItem
                  id={`level-${lvl.value}`}
                  value={lvl.value}
                  className="border-magy-border text-magy-lime-text"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm text-magy-text">{t(lvl.labelKey)}</span>
                  <span className="text-xs text-magy-muted">{t(lvl.descKey)}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </div>
      </CardContent>
    </Card>
  );
};

// #endregion
