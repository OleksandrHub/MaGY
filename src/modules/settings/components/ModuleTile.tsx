import { useT } from '@/i18n/useI18nStore';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { CustomizationPopover } from '@/components/customization/CustomizationPopover';
import { cn } from '@/lib/utils';
import type { CustomizationSchema } from '@/types/customization';
import type { ModuleOption } from '../types';

interface ModuleTileProps {
  module: ModuleOption;
  isEnabled: boolean;
  isAlwaysOn: boolean;
  schema?: CustomizationSchema;
  onToggle: () => void;
}

export const ModuleTile: React.FC<ModuleTileProps> = ({ module, isEnabled, isAlwaysOn, schema, onToggle }) => {
  const t = useT();
  const label = t(module.labelKey);

  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-xl border p-4 transition-colors',
        isEnabled ? 'border-magy-border bg-magy-surface-2/40' : 'border-magy-border/50 opacity-70'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="font-semibold text-magy-text">{label}</span>
        {isAlwaysOn ? (
          <Badge variant="outline" className="text-magy-muted">{t('settings.modules.alwaysOn')}</Badge>
        ) : (
          <Switch checked={isEnabled} onCheckedChange={onToggle} aria-label={label} />
        )}
      </div>
      <p className="flex-1 text-xs text-magy-muted">{t(module.descriptionKey)}</p>
      {schema && isEnabled && (
        <div className="-ml-2">
          <CustomizationPopover schema={schema} label={t('settings.modules.configure')} />
        </div>
      )}
    </div>
  );
};
