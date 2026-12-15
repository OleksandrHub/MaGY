import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { CARD_CLASS } from '../types';

// #region Component

export const HabitsCard: React.FC = () => {
  const t = useT();
  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-violet-text">
          {t('settings.habits.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-xs text-magy-muted">{t('settings.habits.description')}</p>
      </CardContent>
    </Card>
  );
};

// #endregion
