import { useEffect } from 'react';
import { APPEARANCE_CUSTOMIZATION } from '@/modules/settings/appearanceCustomization';
import { THEME_VARIABLE_NAMES, isLightThemeFor, themeVariablesOf } from '@/utils/theme';
import { useCustomization } from './useCustomization';

export const useThemeColors = (prefersLightTheme: boolean) => {
  const { values: appearance } = useCustomization(APPEARANCE_CUSTOMIZATION);
  const isLightTheme = isLightThemeFor(appearance, prefersLightTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('light', isLightTheme);
    root.classList.toggle('stars', appearance.starryBackground && !isLightTheme);
    const variables = themeVariablesOf(appearance, isLightTheme);
    for (const name of THEME_VARIABLE_NAMES) {
      if (name in variables) root.style.setProperty(name, variables[name]);
      else root.style.removeProperty(name);
    }
    return () => {
      root.classList.remove('light', 'stars');
      THEME_VARIABLE_NAMES.forEach((name) => root.style.removeProperty(name));
    };
  }, [appearance, isLightTheme]);
};
