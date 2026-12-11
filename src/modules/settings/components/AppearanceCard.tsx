import { useSettingsStore } from '../store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { SegmentedControl } from '@/components/SegmentedControl';
import { CustomizationPanel } from '@/components/customization/CustomizationPanel';
import { APPEARANCE_CUSTOMIZATION } from '../appearanceCustomization';
import { THEMES, CARD_CLASS } from '../types';

export const AppearanceCard: React.FC = () => {
  const t = useT();
  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text">{t('settings.appearance.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className="text-sm text-magy-text">{t('settings.appearance.themeLabel')}</span>
          <SegmentedControl
            label={t('settings.appearance.themeLabel')}
            options={THEMES.map((theme) => ({ value: theme.value, label: t(theme.labelKey) }))}
            value={themeMode}
            onChange={setThemeMode}
          />
        </div>
        <div className="border-t border-magy-border pt-5">
          <CustomizationPanel schema={APPEARANCE_CUSTOMIZATION} />
        </div>
      </CardContent>
    </Card>
  );
};
