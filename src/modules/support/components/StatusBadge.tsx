import { useT } from '@/i18n/useI18nStore';
import { Badge } from '@/components/ui/badge';
import { STATUS_STYLES } from '../types';
import type { StatusBadgeProps } from '../types';

// #region Component

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const t = useT();
  return <Badge className={STATUS_STYLES[status].badge}>{t(`support.status.${status}`)}</Badge>;
};

// #endregion
