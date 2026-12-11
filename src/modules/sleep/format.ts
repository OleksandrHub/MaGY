import { formatDuration } from '@/utils/duration';
import { MINUS_SIGN, PLUS_SIGN } from './types';

export const formatSignedDuration = (minutes: number): string => {
  if (minutes === 0) return formatDuration(0);
  const sign = minutes > 0 ? PLUS_SIGN : MINUS_SIGN;
  return `${sign}${formatDuration(Math.abs(minutes))}`;
};
