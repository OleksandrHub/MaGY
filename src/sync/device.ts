import { DEVICE_ID_KEY, DEVICE_ID_PREFIX, DEVICE_NAME_KEY } from './types';

let deviceId: string | null = null;

const createDeviceId = () => `${DEVICE_ID_PREFIX}${crypto.randomUUID().slice(0, 8)}`;

export const getDeviceId = (): string => {
  if (deviceId) return deviceId;
  try {
    deviceId = localStorage.getItem(DEVICE_ID_KEY) ?? createDeviceId();
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  } catch {
    deviceId = createDeviceId();
  }
  return deviceId;
};

const DEVICE_NAME_PATTERNS: readonly [RegExp, string][] = [
  [/Android/i, 'Android'],
  [/iPhone|iPad|iPod/i, 'iPhone/iPad'],
  [/Windows/i, 'Windows'],
  [/Mac/i, 'macOS'],
  [/Linux/i, 'Linux'],
];

export const getDeviceName = (): string =>
  localStorage.getItem(DEVICE_NAME_KEY) ||
  (DEVICE_NAME_PATTERNS.find(([pattern]) => pattern.test(navigator.userAgent))?.[1] ?? 'Device');
