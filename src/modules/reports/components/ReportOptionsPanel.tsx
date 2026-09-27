import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Button } from '@/components/ui/button';
import {
  CARD_CLASS,
  REPORT_FIELDS,
  REPORT_FIELD_LABEL_KEY,
  REPORT_LAYOUTS,
  REPORT_LAYOUT_LABEL_KEY,
  REPORT_SECTIONS,
  REPORT_SECTION_LABEL_KEY,
} from '../types';
import type { ReportLayout, ReportOptionsPanelProps } from '../types';

// #region Constants

const GROUP_TITLE_CLASS = 'text-xs font-bold text-magy-muted uppercase tracking-wide mb-2';

const OPTION_CLASS = 'flex items-center gap-2 text-sm text-magy-text cursor-pointer';

const CHECKBOX_CLASS = 'border-magy-border data-checked:bg-magy-lime-primary! data-checked:text-magy-dark-bg!';

// #endregion

// #region Component

export const ReportOptionsPanel: React.FC<ReportOptionsPanelProps> = ({
  options,
  onToggleSection,
  onToggleField,
  onLayoutChange,
  onReset,
}) => {
  const t = useT();

  return (
    <Card className={CARD_CLASS}>
      <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-5 py-4">
        <div>
          <p className={GROUP_TITLE_CLASS}>{t('reports.options.sections')}</p>
          <div className="flex flex-col gap-2">
            {REPORT_SECTIONS.map((section) => (
              <label key={section} className={OPTION_CLASS}>
                <Checkbox
                  checked={options.sections[section]}
                  onCheckedChange={() => onToggleSection(section)}
                  className={CHECKBOX_CLASS}
                />
                {t(REPORT_SECTION_LABEL_KEY[section])}
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className={GROUP_TITLE_CLASS}>{t('reports.options.fields')}</p>
          <div className="flex flex-col gap-2">
            {REPORT_FIELDS.map((field) => (
              <label key={field} className={OPTION_CLASS}>
                <Checkbox
                  checked={options.fields[field]}
                  onCheckedChange={() => onToggleField(field)}
                  className={CHECKBOX_CLASS}
                />
                {t(REPORT_FIELD_LABEL_KEY[field])}
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <p className={GROUP_TITLE_CLASS}>{t('reports.options.layout')}</p>
            <RadioGroup
              value={options.layout}
              onValueChange={(value) => onLayoutChange(value as ReportLayout)}
              className="flex flex-col gap-2"
            >
              {REPORT_LAYOUTS.map((layout) => (
                <label key={layout} htmlFor={`report-layout-${layout}`} className={OPTION_CLASS}>
                  <RadioGroupItem
                    id={`report-layout-${layout}`}
                    value={layout}
                    className="border-magy-border text-magy-lime-text"
                  />
                  {t(REPORT_LAYOUT_LABEL_KEY[layout])}
                </label>
              ))}
            </RadioGroup>
            <p className="text-[11px] text-magy-muted mt-2">{t('reports.options.layoutHint')}</p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={onReset}
            className="self-start text-magy-teal-text hover:text-magy-teal-text"
          >
            {t('reports.options.reset')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

// #endregion
