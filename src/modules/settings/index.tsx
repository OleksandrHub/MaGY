import React from 'react';
import { useSettingsStore, type AccentColor, type ThemeMode } from './store/useSettingsStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

const ACCENTS: { value: AccentColor; label: string; hex: string }[] = [
  { value: 'lime', label: 'Лайм', hex: '#C7EA46' },
  { value: 'violet', label: 'Фіолетовий', hex: '#BF7CE8' },
  { value: 'teal', label: 'Бірюзовий', hex: '#1ABC9C' },
];

const THEMES: { value: ThemeMode; label: string; icon: string }[] = [
  { value: 'dark', label: 'Темна', icon: '🌙' },
  { value: 'light', label: 'Світла', icon: '☀️' },
];

export const SettingsModule: React.FC = () => {
  const {
    userName,
    setUserName,
    accentColor,
    setAccentColor,
    themeMode,
    setThemeMode,
    postponeThreshold,
    setPostponeThreshold,
    autoArchiveCompleted,
    toggleAutoArchive,
    exportData,
    importData,
    clearAllData,
  } = useSettingsStore();

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          importData(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  const cardClassName = 'bg-magy-surface border-magy-border text-magy-text';
  const inputClassName = 'bg-magy-surface-2 border-magy-border text-magy-text';

  return (
    <div className="max-w-3xl font-body">
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">Налаштування</h2>

      <div className="flex flex-col gap-6">
        {/* 👤 Профіль користувача */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-violet-text">
              Профіль користувача
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-magy-muted mb-1 block">Ваше ім'я</label>
              <Input
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className={`${inputClassName} max-w-sm`}
              />
            </div>
          </CardContent>
        </Card>

        {/* 🎨 Персоналізація теми */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-lime-text">
              Персоналізація теми
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div>
              <label className="text-xs text-magy-muted mb-2 block">Тема оформлення</label>
              <RadioGroup
                value={themeMode}
                onValueChange={(value) => setThemeMode(value as ThemeMode)}
                className="flex flex-col gap-3"
              >
                {THEMES.map((theme) => (
                  <label
                    key={theme.value}
                    htmlFor={`theme-${theme.value}`}
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    <RadioGroupItem
                      id={`theme-${theme.value}`}
                      value={theme.value}
                      className="border-magy-border text-magy-lime-text"
                    />
                    <span className="text-sm text-magy-text">
                      {theme.icon} {theme.label}
                    </span>
                  </label>
                ))}
              </RadioGroup>
            </div>

            <div className="h-px bg-magy-border" />

            <div>
              <label className="text-xs text-magy-muted mb-2 block">
                Акцентний колір інтерфейсу
              </label>
              <RadioGroup
                value={accentColor}
                onValueChange={(value) => setAccentColor(value as AccentColor)}
                className="flex flex-col gap-3"
              >
                {ACCENTS.map((accent) => (
                  <label
                    key={accent.value}
                    htmlFor={`accent-${accent.value}`}
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    <RadioGroupItem
                      id={`accent-${accent.value}`}
                      value={accent.value}
                      className="border-magy-border text-magy-lime-text"
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-white/25"
                      style={{ backgroundColor: accent.hex }}
                    />
                    <span className="text-sm text-magy-text">{accent.label}</span>
                  </label>
                ))}
              </RadioGroup>
            </div>
          </CardContent>
        </Card>

        {/* ⚙️ Параметри задач та декомпозиції */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-teal-text">
              Задачі та Декомпозиція
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                Поріг відкладень для підказки декомпозиції (кількість разів)
              </label>
              <Input
                type="number"
                min={1}
                max={10}
                value={postponeThreshold}
                onChange={(e) => setPostponeThreshold(Number(e.target.value))}
                className={`${inputClassName} w-24`}
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-magy-text">
                Автоматично приховувати виконані задачі
              </span>
              <Switch
                checked={autoArchiveCompleted}
                onCheckedChange={toggleAutoArchive}
              />
            </div>
          </CardContent>
        </Card>

        {/* 💾 Дані та Резервне копіювання (Local-First) */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-lime-text">
              Резервне копіювання (Backup & Storage)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-xs text-magy-muted">
              Усі ваші дані зберігаються локально в браузері. Ви можете експортувати їх у JSON
              або відновити з файлу.
            </p>

            <div className="flex flex-wrap gap-4">
              <Button
                onClick={exportData}
                className="bg-magy-violet-primary hover:bg-magy-violet-secondary text-magy-dark-bg font-bold"
              >
                📥 Експортувати дані (JSON)
              </Button>

              <label className="cursor-pointer bg-magy-surface-2 hover:bg-magy-surface-hover border border-magy-border text-magy-text px-4 py-2 rounded-md font-bold text-sm flex items-center justify-center">
                📤 Імпортувати з файлу
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <Button
                onClick={clearAllData}
                variant="destructive"
                className="bg-magy-error text-magy-dark-bg hover:bg-red-300 font-bold ml-auto"
              >
                🗑️ Скинути всі дані
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
