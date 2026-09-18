import { useSettingsStore } from '../store/useSettingsStore';
import { AccentColor, ThemeMode } from '../types';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ACCENTS, THEMES, CARD_CLASS } from '../types';

// #region Component

export const AppearanceCard: React.FC = () => {
  const t = useT();
  const accentColor = useSettingsStore((state) => state.accentColor);
  const setAccentColor = useSettingsStore((state) => state.setAccentColor);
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

        <div className="h-px bg-magy-border" />

        <div>
          <label className="text-xs text-magy-muted mb-2 block">
            {t('settings.appearance.accentLabel')}
          </label>
          <RadioGroup
            value={accentColor}
            onValueChange={(value) => setAccentColor(value as AccentColor)}
            className="flex flex-col gap-3"
          >
            {ACCENTS.map((accent) => (
              <label
                key={accent.value}
                htmlFor={`accent-${accent.value}`}
                className="flex items-center gap-3 cursor-pointer"
              >
                <RadioGroupItem
                  id={`accent-${accent.value}`}
                  value={accent.value}
                  className="border-magy-border text-magy-lime-text"
                />
                <span
                  className="w-4 h-4 rounded-full border border-white/25"
                  style={{ backgroundColor: accent.hex }}
                />
                <span className="text-sm text-magy-text">{t(accent.labelKey)}</span>
              </label>
            ))}
          </RadioGroup>
        </div>
      </CardContent>
    </Card>
  );
};

// #endregion
