import { SlidersHorizontalIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';

interface ModuleSettingsButtonProps {
  onClick?: () => void;
}

export const ModuleSettingsButton: React.FC<ModuleSettingsButtonProps> = ({ onClick }) => {
  const t = useT();
  if (!onClick) return null;

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onClick}
      aria-label={t('customization.open')}
      title={t('customization.open')}
      className="text-magy-muted hover:text-magy-lime-text"
    >
      <SlidersHorizontalIcon />
    </Button>
  );
};
