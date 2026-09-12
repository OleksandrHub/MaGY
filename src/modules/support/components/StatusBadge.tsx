import { useT } from '@/i18n/useI18nStore';
import { Badge } from '@/components/ui/badge';
import { STATUS_STYLES } from '../constants';
import type { SuggestionStatus } from '../types';

/** Colored status badge. */
export const StatusBadge: React.FC<{ status: SuggestionStatus }> = ({ status }) => {
  const t = useT();
  return <Badge className={STATUS_STYLES[status].badge}>{t(`support.status.${status}`)}</Badge>;
};
