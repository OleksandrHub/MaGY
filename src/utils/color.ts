import { isHexColor } from './customization';

const MIN_READABLE_CONTRAST = 3;

const channelLuminance = (channel: number) => {
  const normalized = channel / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
};

export const relativeLuminance = (hex: string) => {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return 0.2126 * channelLuminance(red) + 0.7152 * channelLuminance(green) + 0.0722 * channelLuminance(blue);
};

export const contrastRatio = (firstHex: string, secondHex: string) => {
  const [lighter, darker] = [relativeLuminance(firstHex), relativeLuminance(secondHex)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
};

export const isLightColor = (hex: string) => contrastRatio(hex, '#000000') > contrastRatio(hex, '#FFFFFF');

export const hasPoorContrast = (firstColor: unknown, secondColor: unknown) =>
  isHexColor(firstColor) && isHexColor(secondColor) && contrastRatio(firstColor, secondColor) < MIN_READABLE_CONTRAST;
