import { useCustomizationStore } from '@/store/useCustomizationStore';
import { AccentColor } from './types';
import { useSettingsStore } from './store/useSettingsStore';
import { APPEARANCE_SCOPE } from './appearanceCustomization';

const LEGACY_ACCENT_HEX: Record<AccentColor, string | null> = {
  [AccentColor.Lime]: null,
  [AccentColor.Violet]: '#BF7CE8',
  [AccentColor.Teal]: '#1ABC9C',
};

export const migrateLegacyAccentColor = () => {
  const { accentColor, setAccentColor } = useSettingsStore.getState();
  const legacyHex = LEGACY_ACCENT_HEX[accentColor];
  if (legacyHex === null) return;
  const customization = useCustomizationStore.getState();
  if (customization.valuesByScope[APPEARANCE_SCOPE]?.accentColor === undefined) {
    customization.setValue(APPEARANCE_SCOPE, 'accentColor', legacyHex);
  }
  setAccentColor(AccentColor.Lime);
};
