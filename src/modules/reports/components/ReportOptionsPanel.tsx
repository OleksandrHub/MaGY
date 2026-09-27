import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Button } from '@/components/ui/button';
import {
  CARD_CLASS,
  REPORT_LAYOUTS,
  REPORT_LAYOUT_LABEL_KEY,
  REPORT_SECTIONS,
  REPORT_SECTION_LABEL_KEY,
  SECTION_COLUMNS,
  columnLabelKey,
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
  onToggleColumn,
  onLayoutChange,
  onReset,
}) => {
  const t = useT();

  return (
    <Card className={CARD_CLASS}>
      <CardContent className="flex flex-col gap-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <span className={`${GROUP_TITLE_CLASS} mb-0`}>{t('reports.options.layout')}</span>
            <RadioGroup
              value={options.layout}
              onValueChange={(value) => onLayoutChange(value as ReportLayout)}
              className="flex items-center gap-4"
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
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={onReset}
            className="text-magy-teal-text hover:text-magy-teal-text"
          >
            {t('reports.options.reset')}
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {REPORT_SECTIONS.map((section) => {
            const enabled = options.sections[section];
            return (
              <div key={section} className="rounded-lg border border-magy-border bg-magy-surface-2 px-3 py-2.5">
                <label className={`${OPTION_CLASS} font-bold`}>
                  <Checkbox
                    checked={enabled}
                    onCheckedChange={() => onToggleSection(section)}
                    className={CHECKBOX_CLASS}
                  />
                  {t(REPORT_SECTION_LABEL_KEY[section])}
                </label>
                <div className={`mt-2 ml-6 flex flex-col gap-1.5 ${enabled ? '' : 'opacity-50'}`}>
                  {SECTION_COLUMNS[section].map((column) => (
                    <label key={column} className={`${OPTION_CLASS} text-xs`}>
                      <Checkbox
                        checked={options.columns[column]}
                        disabled={!enabled}
                        onCheckedChange={() => onToggleColumn(column)}
                        className={CHECKBOX_CLASS}
                      />
                      {t(columnLabelKey(column))}
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-magy-muted">{t('reports.options.layoutHint')}</p>
      </CardContent>
    </Card>
  );
};

// #endregion
