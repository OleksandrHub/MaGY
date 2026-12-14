import { DEVICE_ID_KEY, DEVICE_ID_PREFIX } from './types';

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
