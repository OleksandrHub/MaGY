import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Settings2Icon } from 'lucide-react';
import { CARD_CLASS, INPUT_CLASS, RESERVE_SOURCES, TAX_PERIODS } from '../types';
import type { TaxSettingsCardProps } from '../types';

// #region Internal helpers

const toggleClass = (active: boolean): string =>
  `flex-1 py-2 text-sm rounded-md cursor-pointer transition-colors ${
    active ? 'bg-magy-violet-primary text-magy-dark-bg font-bold' : 'text-magy-muted hover:text-magy-text'
  }`;

const DEFAULT_RESERVE_SOURCE = 'HOT';

const MIN_DUE_DAY = 1;

const MAX_DUE_DAY = 28;

// #endregion

// #region Component

export const TaxSettingsCard: React.FC<TaxSettingsCardProps> = ({ config, onChange }) => {
  const t = useT();

  return (
    <Card className={CARD_CLASS}>
      <CardHeader className="flex-row items-center gap-2">
        <Settings2Icon className="size-4 text-magy-violet-primary shrink-0" />
        <CardTitle className="text-lg font-heading text-magy-violet-text">
          {t('finance.tax.settingsTitle')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm text-magy-text block">{t('finance.tax.enabled')}</span>
            <span className="text-[11px] text-magy-muted">{t('finance.tax.enabledHint')}</span>
          </div>
          <Switch
            checked={config.enabled}
            onCheckedChange={(enabled) => onChange({ ...config, enabled })}
          />
        </div>

        {config.enabled && (
          <>
            <div className="h-px bg-magy-border" />
            <div className="grid gap-3 items-end grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
              <div>
                <label className="text-xs text-magy-muted mb-1 block">
                  {t('finance.tax.defaultPercentage')}
                </label>
                <DraftNumberInput
                  value={config.defaultPercentage}
                  step={0.1}
                  min={0}
                  max={100}
                  onChange={(defaultPercentage) => onChange({ ...config, defaultPercentage })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="text-xs text-magy-muted mb-1 block">
                  {t('finance.tax.monthlyFixed')}
                </label>
                <DraftNumberInput
                  value={config.monthlyFixed}
                  step={0.01}
                  min={0}
                  onChange={(monthlyFixed) => onChange({ ...config, monthlyFixed })}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="text-xs text-magy-muted mb-1 block">{t('finance.tax.period')}</label>
                <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1">
                  {TAX_PERIODS.map((period) => (
                    <button
                      key={period}
                      type="button"
                      onClick={() => onChange({ ...config, period })}
                      className={toggleClass(config.period === period)}
                    >
                      {t(
                        period === 'MONTHLY'
                          ? 'finance.tax.periodMonthly'
                          : 'finance.tax.periodQuarterly'
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-magy-muted mb-1 block">{t('finance.tax.dueDay')}</label>
                <DraftNumberInput
                  value={config.dueDay}
                  min={MIN_DUE_DAY}
                  max={MAX_DUE_DAY}
                  onChange={(dueDay) => onChange({ ...config, dueDay })}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="text-xs text-magy-muted mb-1 block">
                  {t('finance.tax.reserveSource')}
                </label>
                <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1">
                  {RESERVE_SOURCES.map((source) => (
                    <button
                      key={source}
                      type="button"
                      onClick={() => onChange({ ...config, reserveSource: source })}
                      className={toggleClass(
                        (config.reserveSource ?? DEFAULT_RESERVE_SOURCE) === source
                      )}
                    >
                      {t(source === 'HOT' ? 'finance.tax.reserveHot' : 'finance.tax.reserveCold')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
