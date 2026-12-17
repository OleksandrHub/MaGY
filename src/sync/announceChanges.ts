import { toast } from 'sonner';
import { useI18nStore } from '@/i18n/useI18nStore';
import { SyncMode, type ApplyResult, type SyncRunOptions } from './types';

export const announceChanges = (
  mode: SyncMode,
  { changedTables, changedConfigKeys }: ApplyResult,
  { quiet }: SyncRunOptions = {}
): void => {
  const { t } = useI18nStore.getState();
  if (quiet && mode === SyncMode.Push) return;
  if (mode === SyncMode.Push) return void toast.success(t('sync.drive.pushed'));
  const sections = changedTables.map((table) => t(`sync.count.${table}`));
  if (changedConfigKeys.length > 0) sections.push(t('sync.drive.settings'));
  if (sections.length === 0 && quiet) return;
  if (sections.length === 0) return void toast.success(t('sync.drive.nothingNew'));
  toast.success(t('sync.drive.received', { sections: sections.join(', ') }));
};
