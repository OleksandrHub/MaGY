import { THEME_COLOR } from '@/types/customization';
import { isLightColor } from './color';
import type { CustomizationValues } from '@/types/customization';
import type { APPEARANCE_CUSTOMIZATION } from '@/modules/settings/appearanceCustomization';

type AppearanceValues = CustomizationValues<typeof APPEARANCE_CUSTOMIZATION>;

const mixWithText = (color: string, colorShare: number) =>
  `color-mix(in srgb, ${color} ${colorShare}%, var(--magy-text))`;

const accentVariablesOf = (accent: string, isLight: boolean): Record<string, string> => {
  const readableAccent = isLight ? `color-mix(in srgb, ${accent} 55%, black)` : accent;
  return {
    '--color-lime-primary': accent,
    '--color-lime-secondary': `color-mix(in srgb, ${accent} 80%, black)`,
    '--color-lime-text': readableAccent,
    '--magy-note-link': readableAccent,
    '--magy-note-accent': readableAccent,
    '--primary': accent,
    '--ring': accent,
  };
};

const backgroundVariablesOf = (background: string): Record<string, string> => ({
  '--magy-bg': background,
  '--background': background,
});

const surfaceVariablesOf = (surface: string): Record<string, string> => {
  const raisedSurface = mixWithText(surface, 92);
  const border = mixWithText(surface, 80);
  return {
    '--magy-surface': surface,
    '--card': surface,
    '--popover': surface,
    '--magy-surface-2': raisedSurface,
    '--secondary': raisedSurface,
    '--muted': raisedSurface,
    '--accent': raisedSurface,
    '--magy-surface-hover': mixWithText(surface, 86),
    '--magy-border': border,
    '--border': border,
    '--input': border,
  };
};

export const THEME_VARIABLE_NAMES = [
  ...Object.keys(accentVariablesOf(THEME_COLOR, false)),
  ...Object.keys(backgroundVariablesOf(THEME_COLOR)),
  ...Object.keys(surfaceVariablesOf(THEME_COLOR)),
];

export const isLightThemeFor = (appearance: AppearanceValues, prefersLightTheme: boolean) => {
  const baseColor = [appearance.surfaceColor, appearance.backgroundColor].find((color) => color !== THEME_COLOR);
  return baseColor ? isLightColor(baseColor) : prefersLightTheme;
};

export const themeVariablesOf = (appearance: AppearanceValues, isLight: boolean): Record<string, string> => ({
  ...(appearance.accentColor !== THEME_COLOR && accentVariablesOf(appearance.accentColor, isLight)),
  ...(appearance.backgroundColor !== THEME_COLOR && backgroundVariablesOf(appearance.backgroundColor)),
  ...(appearance.surfaceColor !== THEME_COLOR && surfaceVariablesOf(appearance.surfaceColor)),
});
