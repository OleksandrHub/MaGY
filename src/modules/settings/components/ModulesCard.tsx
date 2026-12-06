import { useState } from 'react';
import { useModuleStore } from '@/store/useModulesStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CUSTOMIZATION_SCHEMAS } from '@/modules/customizationSchemas';
import type { ModuleKey } from '@/types/modules';
import { MODULES, CARD_CLASS, ALWAYS_ON_MODULE } from '../types';
import { ModuleSettingsRow } from './ModuleSettingsRow';

const schemaOfModule = (moduleKey: ModuleKey) => CUSTOMIZATION_SCHEMAS.find((schema) => schema.moduleKey === moduleKey);

export const ModulesCard: React.FC = () => {
  const t = useT();
  const modules = useModuleStore((state) => state.modules);
  const toggleModule = useModuleStore((state) => state.toggleModule);
  const enableAllModules = useModuleStore((state) => state.enableAllModules);
  const [expandedModule, setExpandedModule] = useState<ModuleKey | null>(null);

  const toggleExpanded = (moduleKey: ModuleKey) =>
    setExpandedModule((current) => (current === moduleKey ? null : moduleKey));

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-violet-text">{t('settings.modules.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="text-xs text-magy-muted">{t('settings.modules.description')}</p>
        <div className="flex flex-col divide-y divide-magy-border">
          {MODULES.map((module) => (
            <ModuleSettingsRow
              key={module.key}
              label={t(module.labelKey)}
              isEnabled={modules[module.key]}
              isAlwaysOn={module.key === ALWAYS_ON_MODULE}
              schema={schemaOfModule(module.key)}
              isExpanded={expandedModule === module.key}
              onToggleEnabled={() => toggleModule(module.key)}
              onToggleExpanded={() => toggleExpanded(module.key)}
            />
          ))}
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
