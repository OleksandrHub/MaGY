import { SlidersHorizontalIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { CustomizationPanel } from '@/components/customization/CustomizationPanel';
import { cn } from '@/lib/utils';
import type { CustomizationSchema } from '@/types/customization';

interface ModuleSettingsRowProps {
  label: string;
  isEnabled: boolean;
  isAlwaysOn: boolean;
  schema?: CustomizationSchema;
  isExpanded: boolean;
  onToggleEnabled: () => void;
  onToggleExpanded: () => void;
}

export const ModuleSettingsRow: React.FC<ModuleSettingsRowProps> = ({
  label,
  isEnabled,
  isAlwaysOn,
  schema,
  isExpanded,
  onToggleEnabled,
  onToggleExpanded,
}) => {
  const t = useT();
  const canCustomize = schema !== undefined && isEnabled;

  return (
    <div className="py-3 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-magy-text">
          {label}
          {isAlwaysOn && <span className="ml-2 text-xs text-magy-muted">{t('settings.modules.alwaysOn')}</span>}
        </span>
        <div className="flex items-center gap-2">
          {canCustomize && (
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={onToggleExpanded}
              aria-expanded={isExpanded}
              aria-label={t('settings.modules.customize', { name: label })}
              title={t('settings.modules.customize', { name: label })}
              className={cn('text-magy-muted hover:text-magy-lime-text', isExpanded && 'text-magy-lime-text')}
            >
              <SlidersHorizontalIcon />
            </Button>
          )}
          <Switch checked={isEnabled} disabled={isAlwaysOn} onCheckedChange={onToggleEnabled} />
        </div>
      </div>
      {canCustomize && isExpanded && (
        <div className="rounded-lg border border-magy-border bg-magy-surface-2/40 p-3">
          <CustomizationPanel schema={schema} />
        </div>
      )}
    </div>
  );
};
