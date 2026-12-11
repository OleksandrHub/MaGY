import { useSettingsStore } from '../store/useSettingsStore';
import { ThemeMode } from '../types';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { THEMES, CARD_CLASS } from '../types';

// #region Component

export const AppearanceCard: React.FC = () => {
  const t = useT();
  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text">
          {t('settings.appearance.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div>
          <label className="text-xs text-magy-muted mb-2 block">
            {t('settings.appearance.themeLabel')}
          </label>
          <RadioGroup
            value={themeMode}
            onValueChange={(value) => setThemeMode(value as ThemeMode)}
            className="flex flex-col gap-3"
          >
            {THEMES.map((theme) => (
              <label
                key={theme.value}
                htmlFor={`theme-${theme.value}`}
                className="flex items-center gap-3 cursor-pointer"
              >
                <RadioGroupItem
                  id={`theme-${theme.value}`}
                  value={theme.value}
                  className="border-magy-border text-magy-lime-text"
                />
                <span className="text-sm text-magy-text">{t(theme.labelKey)}</span>
              </label>
            ))}
          </RadioGroup>
        </div>
      </CardContent>
    </Card>
  );
};

// #endregion
