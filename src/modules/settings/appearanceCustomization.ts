import { defineCustomization } from '@/utils/customization';
import { ACCENT_PALETTE, OptionKind, SURFACE_PALETTE, THEME_COLOR } from '@/types/customization';
import type { StoredOptionValues } from '@/types/customization';
import { isHexColor } from '@/utils/customization';
import { isLightColor } from '@/utils/color';

export const APPEARANCE_SCOPE = 'appearance';

const DEFAULT_ACCENT_COLOR = '#BF7CE8';

const AppearanceGroup = {
  Colors: 'colors',
} as const;

const hasMixedBrightness = ({ backgroundColor, surfaceColor }: StoredOptionValues) =>
  isHexColor(backgroundColor) && isHexColor(surfaceColor) && isLightColor(backgroundColor) !== isLightColor(surfaceColor);

export const APPEARANCE_CUSTOMIZATION = defineCustomization({
  scope: APPEARANCE_SCOPE,
  titleKey: 'appearance.customize.title',
  groups: [
    {
      id: AppearanceGroup.Colors,
      titleKey: 'appearance.customize.group.colors',
      hintKey: 'appearance.customize.themeFollowsBackground',
    },
  ],
  warnings: [
    {
      group: AppearanceGroup.Colors,
      messageKey: 'appearance.customize.warning.mixedBrightness',
      isActive: hasMixedBrightness,
    },
  ],
  options: {
    starryBackground: {
      group: AppearanceGroup.Colors,
      kind: OptionKind.Toggle,
      labelKey: 'appearance.customize.starryBackground',
      defaultValue: true,
    },
    accentColor: {
      group: AppearanceGroup.Colors,
      kind: OptionKind.Color,
      labelKey: 'appearance.customize.accentColor',
      palette: ACCENT_PALETTE,
      defaultValue: DEFAULT_ACCENT_COLOR,
    },
    secondaryColor: {
      group: AppearanceGroup.Colors,
      kind: OptionKind.Color,
      labelKey: 'appearance.customize.secondaryColor',
      palette: ACCENT_PALETTE,
      defaultValue: THEME_COLOR,
    },
    tertiaryColor: {
      group: AppearanceGroup.Colors,
      kind: OptionKind.Color,
      labelKey: 'appearance.customize.tertiaryColor',
      palette: ACCENT_PALETTE,
      defaultValue: THEME_COLOR,
    },
    backgroundColor: {
      group: AppearanceGroup.Colors,
      kind: OptionKind.Color,
      labelKey: 'appearance.customize.backgroundColor',
      palette: SURFACE_PALETTE,
      defaultValue: THEME_COLOR,
    },
    surfaceColor: {
      group: AppearanceGroup.Colors,
      kind: OptionKind.Color,
      labelKey: 'appearance.customize.surfaceColor',
      palette: SURFACE_PALETTE,
      defaultValue: THEME_COLOR,
    },
  },
});
