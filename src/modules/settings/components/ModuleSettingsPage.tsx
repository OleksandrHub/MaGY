import { ArrowLeftIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import type { CustomizationSchema } from '@/types/customization';
import { CustomizationCard } from './CustomizationCard';
import { MODULE_SETTINGS_EXTRAS } from '../moduleSettingsExtras';

interface ModuleSettingsPageProps {
  schema: CustomizationSchema;
  title: string;
  onBack: () => void;
}

export const ModuleSettingsPage: React.FC<ModuleSettingsPageProps> = ({ schema, title, onBack }) => {
  const t = useT();
  const extras = (schema.moduleKey && MODULE_SETTINGS_EXTRAS[schema.moduleKey]) || [];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 text-magy-muted hover:text-magy-lime-text">
          <ArrowLeftIcon className="size-4" />
          {t('settings.modules.back')}
        </Button>
        <h3 className="text-xl font-heading text-magy-violet-text">{title}</h3>
      </div>
      {extras.map((Extra, index) => (
        <Extra key={index} />
      ))}
      {schema.groups?.length ? (
        schema.groups.map((group) => <CustomizationCard key={group.id} schema={schema} groupId={group.id} />)
      ) : (
        <CustomizationCard schema={schema} />
      )}
    </section>
  );
};
