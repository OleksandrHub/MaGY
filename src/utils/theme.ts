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

const readableOf = (color: string, isLight: boolean) => (isLight ? `color-mix(in srgb, ${color} 55%, black)` : color);

const secondaryVariablesOf = (color: string, isLight: boolean): Record<string, string> => ({
  '--color-violet-primary': color,
  '--color-violet-secondary': `color-mix(in srgb, ${color} 70%, white)`,
  '--color-violet-text': readableOf(color, isLight),
  '--color-violet-secondary-text': readableOf(color, isLight),
});

const tertiaryVariablesOf = (color: string, isLight: boolean): Record<string, string> => ({
  '--color-teal-primary': color,
  '--color-teal-secondary': `color-mix(in srgb, ${color} 80%, white)`,
  '--color-teal-text': readableOf(color, isLight),
});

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
  ...Object.keys(secondaryVariablesOf(THEME_COLOR, false)),
  ...Object.keys(tertiaryVariablesOf(THEME_COLOR, false)),
  ...Object.keys(backgroundVariablesOf(THEME_COLOR)),
  ...Object.keys(surfaceVariablesOf(THEME_COLOR)),
];

export const isLightThemeFor = (appearance: AppearanceValues, prefersLightTheme: boolean) => {
  const baseColor = [appearance.surfaceColor, appearance.backgroundColor].find((color) => color !== THEME_COLOR);
  return baseColor ? isLightColor(baseColor) : prefersLightTheme;
};

export const themeVariablesOf = (appearance: AppearanceValues, isLight: boolean): Record<string, string> => ({
  ...(appearance.accentColor !== THEME_COLOR && accentVariablesOf(appearance.accentColor, isLight)),
  ...(appearance.secondaryColor !== THEME_COLOR && secondaryVariablesOf(appearance.secondaryColor, isLight)),
  ...(appearance.tertiaryColor !== THEME_COLOR && tertiaryVariablesOf(appearance.tertiaryColor, isLight)),
  ...(appearance.backgroundColor !== THEME_COLOR && backgroundVariablesOf(appearance.backgroundColor)),
  ...(appearance.surfaceColor !== THEME_COLOR && surfaceVariablesOf(appearance.surfaceColor)),
});
