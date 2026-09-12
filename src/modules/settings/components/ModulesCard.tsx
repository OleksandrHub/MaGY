import { useModuleStore } from '@/store/useModulesStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { MODULES, CARD_CLASS } from '../constants';

/** ⚙️ Modules: per-module visibility toggles (tasks always on). */
export const ModulesCard: React.FC = () => {
  const t = useT();
  const modules = useModuleStore((state) => state.modules);
  const toggleModule = useModuleStore((state) => state.toggleModule);
  const enableAllModules = useModuleStore((state) => state.enableAllModules);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-violet-text">
          {t('settings.modules.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-xs text-magy-muted">{t('settings.modules.description')}</p>
        <div className="flex flex-col gap-3">
          {MODULES.map((module) => {
            const alwaysOn = module.key === 'tasks';
            return (
              <div key={module.key} className="flex items-center justify-between gap-3">
                <span className="text-sm text-magy-text">
                  {t(module.labelKey)}
                  {alwaysOn && (
                    <span className="ml-2 text-xs text-magy-muted">{t('settings.modules.alwaysOn')}</span>
                  )}
                </span>
                <Switch
                  checked={modules[module.key]}
                  disabled={alwaysOn}
                  onCheckedChange={() => toggleModule(module.key)}
                />
              </div>
            );
          })}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={enableAllModules}
          className="self-start text-magy-lime-text hover:text-magy-lime-text"
        >
          {t('settings.modules.enableAll')}
        </Button>
      </CardContent>
    </Card>
  );
};
