import { useT, useI18nStore } from '@/i18n/useI18nStore';
import type { Language } from '@/i18n/translations';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { LANGUAGES, CARD_CLASS } from '../constants';

/** 🌐 Interface language. */
export const LanguageCard: React.FC = () => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const setLanguage = useI18nStore((state) => state.setLanguage);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text">
          {t('settings.language.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <RadioGroup
          value={language}
          onValueChange={(value) => setLanguage(value as Language)}
          className="flex flex-col gap-3"
        >
          {LANGUAGES.map((lang) => (
            <label
              key={lang.value}
              htmlFor={`language-${lang.value}`}
              className="flex items-center gap-3 cursor-pointer"
            >
              <RadioGroupItem
                id={`language-${lang.value}`}
                value={lang.value}
                className="border-magy-border text-magy-lime-text"
              />
              <span className="text-sm text-magy-text">{t(lang.labelKey)}</span>
            </label>
          ))}
        </RadioGroup>
      </CardContent>
    </Card>
  );
};
