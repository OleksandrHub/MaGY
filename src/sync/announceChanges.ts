import { toast } from 'sonner';
import { useI18nStore } from '@/i18n/useI18nStore';
import type { ApplyResult } from './types';

export const announceChanges = ({ changedTables, changedConfigKeys }: ApplyResult): void => {
  const { t } = useI18nStore.getState();
  const sections = changedTables.map((table) => t(`sync.count.${table}`));
  if (changedConfigKeys.length > 0) sections.push(t('sync.drive.settings'));
  if (sections.length > 0) toast.success(t('sync.drive.received', { sections: sections.join(', ') }));
};
