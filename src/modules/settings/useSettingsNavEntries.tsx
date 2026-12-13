import { ArrowLeftIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import type { NavEntry } from '@/components/layout/types';
import { useSettingsNavStore } from './store/useSettingsNavStore';
import { SETTINGS_SECTIONS } from './settingsSections';

export const useSettingsNavEntries = (onExit: () => void): NavEntry[] => {
  const t = useT();
  const section = useSettingsNavStore((state) => state.section);
  const query = useSettingsNavStore((state) => state.query);
  const selectSection = useSettingsNavStore((state) => state.selectSection);

  return [
    { key: 'exit', label: t('settings.exit'), icon: <ArrowLeftIcon size={18} />, isActive: false, onClick: onExit },
    ...SETTINGS_SECTIONS.map(({ value, labelKey, icon: Icon }) => ({
      key: value,
      label: t(labelKey),
      icon: <Icon size={18} />,
      isActive: !query && value === section,
      onClick: () => selectSection(value),
    })),
  ];
};
