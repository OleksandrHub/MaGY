import { useModuleSettingsView } from '../store/useModuleSettingsView';
import { useModuleStore } from '@/store/useModulesStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CUSTOMIZATION_SCHEMAS } from '@/modules/customizationSchemas';
import type { ModuleKey } from '@/types/modules';
import { MODULES, MODULE_GROUPS, CARD_CLASS, ALWAYS_ON_MODULE } from '../types';
import { ModuleTile } from './ModuleTile';

const schemaOfModule = (moduleKey: ModuleKey) => CUSTOMIZATION_SCHEMAS.find((schema) => schema.moduleKey === moduleKey);

export const ModulesCard: React.FC = () => {
  const t = useT();
  const modules = useModuleStore((state) => state.modules);
  const toggleModule = useModuleStore((state) => state.toggleModule);
  const enableAllModules = useModuleStore((state) => state.enableAllModules);
  const openModuleSettings = useModuleSettingsView((state) => state.open);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-violet-text">{t('settings.modules.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <p className="text-xs text-magy-muted">{t('settings.modules.description')}</p>
        {MODULE_GROUPS.map((group) => (
          <section key={group.value} className="flex flex-col gap-3">
            <h3 className="text-sm font-heading text-magy-lime-text">{t(group.labelKey)}</h3>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {MODULES.filter((module) => module.group === group.value).map((module) => (
                <ModuleTile
                  key={module.key}
                  module={module}
                  isEnabled={modules[module.key]}
                  isAlwaysOn={module.key === ALWAYS_ON_MODULE}
                  schema={schemaOfModule(module.key)}
                  onToggle={() => toggleModule(module.key)}
                  onConfigure={() => openModuleSettings(module.key)}
                />
              ))}
            </div>
          </section>
        ))}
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
