import { useT } from '@/i18n/useI18nStore';
import { Switch } from '@/components/ui/switch';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { MAX_MINUTES, MIN_MINUTES } from '../types';
import type { SettingsCardProps } from '../types';

// #region Component

export const SettingsCard: React.FC<SettingsCardProps> = ({ settings, onChange }) => {
  const t = useT();

  const numberFields = [
    { key: 'focusMinutes', labelKey: 'pomodoro.focusMin', value: settings.focusMinutes },
    { key: 'shortBreakMinutes', labelKey: 'pomodoro.shortMin', value: settings.shortBreakMinutes },
    { key: 'longBreakMinutes', labelKey: 'pomodoro.longMin', value: settings.longBreakMinutes },
    {
      key: 'sessionsBeforeLongBreak',
      labelKey: 'pomodoro.sessionsBeforeLong',
      value: settings.sessionsBeforeLongBreak,
    },
  ] as const;

  const toggles = [
    { key: 'autoStartBreaks', labelKey: 'pomodoro.autoStart', value: settings.autoStartBreaks },
    { key: 'soundEnabled', labelKey: 'pomodoro.sound', value: settings.soundEnabled },
  ] as const;

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text">
          {t('pomodoro.settings')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          {numberFields.map((field) => (
            <div key={field.key}>
              <label className="text-xs text-magy-muted mb-1 block">{t(field.labelKey)}</label>
              <DraftNumberInput
                value={field.value}
                min={MIN_MINUTES}
                max={MAX_MINUTES}
                onChange={(value) => onChange({ [field.key]: value })}
                className="w-full bg-magy-surface-2 border-magy-border text-magy-text text-sm"
              />
            </div>
          ))}
        </div>

        {toggles.map((toggle) => (
          <div key={toggle.key} className="flex items-center justify-between">
            <span className="text-sm text-magy-text">{t(toggle.labelKey)}</span>
            <Switch
              checked={toggle.value}
              onCheckedChange={(checked) => onChange({ [toggle.key]: checked })}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

// #endregion
