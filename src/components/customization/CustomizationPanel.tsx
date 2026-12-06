import { useT } from '@/i18n/useI18nStore';
import { useCustomization } from '@/hooks/useCustomization';
import { Button } from '@/components/ui/button';
import { optionEntriesOf } from '@/utils/customization';
import type { CustomizationSchema } from '@/types/customization';
import { OptionList } from './OptionList';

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

  return (
    <div className="flex flex-col gap-5">
      {showGroupHeadings ? (
        schema.groups?.map((group) => (
          <section key={group.id} className="flex flex-col gap-3 not-first:border-t not-first:border-magy-border not-first:pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-magy-muted">{t(group.titleKey)}</h4>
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
