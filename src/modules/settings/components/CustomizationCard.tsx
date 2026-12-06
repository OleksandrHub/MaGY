import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CustomizationPanel } from '@/components/customization/CustomizationPanel';
import { groupTitleKeyOf } from '@/utils/customization';
import type { CustomizationSchema } from '@/types/customization';
import { CARD_CLASS } from '../types';

interface CustomizationCardProps {
  schema: CustomizationSchema;
  groupId?: string;
}

export const CustomizationCard: React.FC<CustomizationCardProps> = ({ schema, groupId }) => {
  const t = useT();
  const titleKey = groupId ? groupTitleKeyOf(schema, groupId) : schema.titleKey;

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text">{t(titleKey)}</CardTitle>
      </CardHeader>
      <CardContent>
        <CustomizationPanel schema={schema} groupId={groupId} />
      </CardContent>
    </Card>
  );
};
