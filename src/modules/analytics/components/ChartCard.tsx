import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { CARD_CLASS, CARD_TITLE_CLASS } from '../types';
import type { ChartCardProps } from '../types';

// #region Component

export const ChartCard: React.FC<ChartCardProps> = ({ title, icon, children }) => (
  <Card className={CARD_CLASS}>
    <CardHeader>
      <CardTitle className={CARD_TITLE_CLASS}>
        {icon}
        {title}
      </CardTitle>
    </CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);

// #endregion
