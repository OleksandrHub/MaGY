import { useT } from '@/i18n/useI18nStore';
import { useCustomization } from '@/hooks/useCustomization';
import { Button } from '@/components/ui/button';
import { optionEntriesOf } from '@/utils/customization';
import type { CustomizationSchema } from '@/types/customization';
import { OptionList } from './OptionList';
import { CustomizationWarnings } from './CustomizationWarnings';

interface CustomizationPanelProps {
  schema: CustomizationSchema;
  groupId?: string;
}

export const CustomizationPanel: React.FC<CustomizationPanelProps> = ({ schema, groupId }) => {
  const t = useT();
  const { values, setOption, resetToDefaults } = useCustomization(schema);

  const visibleEntriesOf = (group?: string) =>
    optionEntriesOf(schema, group).filter(([, option]) => !option.isHidden?.(values));
  const panelOptionKeys = optionEntriesOf(schema, groupId).map(([key]) => key);
  const showGroupHeadings = groupId === undefined && schema.groups !== undefined;
  const panelHintKey = groupId ? schema.groups?.find((group) => group.id === groupId)?.hintKey : undefined;
  const activeWarnings = (schema.warnings ?? []).filter(
    (warning) => (groupId === undefined || warning.group === groupId) && warning.isActive(values)
  );

  return (
    <div className="flex flex-col gap-5">
      {panelHintKey && <p className="text-xs text-magy-muted -mt-1">{t(panelHintKey)}</p>}
      <CustomizationWarnings warnings={activeWarnings} />
      {showGroupHeadings ? (
        schema.groups?.map((group) => (
          <section key={group.id} className="flex flex-col gap-3 not-first:border-t not-first:border-magy-border not-first:pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-magy-muted">{t(group.titleKey)}</h4>
            {group.hintKey && <p className="text-xs text-magy-muted">{t(group.hintKey)}</p>}
            <OptionList scope={schema.scope} options={visibleEntriesOf(group.id)} values={values} onChange={setOption} />
          </section>
        ))
      ) : (
        <OptionList scope={schema.scope} options={visibleEntriesOf(groupId)} values={values} onChange={setOption} />
      )}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => resetToDefaults(panelOptionKeys)}
        className="self-start text-magy-lime-text hover:text-magy-lime-text"
      >
        {t('customization.resetToDefaults')}
      </Button>
    </div>
  );
};
