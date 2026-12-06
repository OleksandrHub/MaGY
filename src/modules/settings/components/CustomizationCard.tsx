import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CustomizationPanel } from '@/components/customization/CustomizationPanel';
import type { CustomizationSchema } from '@/types/customization';
import { CARD_CLASS } from '../types';

interface CustomizationCardProps {
  schema: CustomizationSchema;
}

export const CustomizationCard: React.FC<CustomizationCardProps> = ({ schema }) => {
  const t = useT();

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text">{t(schema.titleKey)}</CardTitle>
      </CardHeader>
      <CardContent>
        <CustomizationPanel schema={schema} />
      </CardContent>
    </Card>
  );
};
