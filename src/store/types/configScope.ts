import { APP_CONFIG_KEYS } from '@/lib/db';
import { REPORT_OPTIONS_STORAGE_NAME } from '@/modules/reports/types';
import { CONFIG_STAMPS_KEY } from '@/sync/types';

export const SHARED_CONFIG_SCOPE = 'shared';

export const CONFIG_OWNER_KEY = 'magy-config-owner';

export const CONFIG_SAVED_PREFIX = 'magy-config-saved@';

export const PENDING_EMAIL_KEY = 'magy-pending-email';

const DEVICE_WIDE_KEYS = ['magy-i18n-storage'];

export const ACCOUNT_CONFIG_KEYS = [
  ...APP_CONFIG_KEYS.filter((key) => !DEVICE_WIDE_KEYS.includes(key)),
  'magy-dashboard-storage',
  'magy-pomodoro-storage',
  REPORT_OPTIONS_STORAGE_NAME,
  CONFIG_STAMPS_KEY,
];
