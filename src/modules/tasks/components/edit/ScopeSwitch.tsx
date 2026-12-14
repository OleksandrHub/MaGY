import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { EDIT_SCOPES, EditScope } from '../../types';

interface ScopeSwitchProps {
  value: EditScope;
  onChange: (value: EditScope) => void;
}

export const ScopeSwitch: React.FC<ScopeSwitchProps> = ({ value, onChange }) => {
  const t = useT();

  return (
    <div>
      <label className="text-xs text-magy-muted mb-1 block">{t('edit.scopeLabel')}</label>
      <div className="flex gap-1 rounded-lg border border-magy-border p-1">
        {EDIT_SCOPES.map((scope) => (
          <Button
            key={scope.value}
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={value === scope.value}
            onClick={() => onChange(scope.value)}
            className={cn(
              'flex-1',
              value === scope.value ? 'bg-magy-lime-primary! text-magy-dark-bg! font-bold' : 'text-magy-muted'
            )}
          >
            {t(scope.labelKey)}
          </Button>
        ))}
      </div>
      {value === EditScope.Series && <p className="mt-1 text-xs text-magy-muted">{t('edit.scopeSeriesHint')}</p>}
    </div>
  );
};
