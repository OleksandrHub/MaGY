import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { Pagination } from '@/components/ui/pagination';
import { Card, CardContent } from '@/components/ui/card';
import { SuggestionCard } from './SuggestionCard';
import { PAGE_SIZES, CARD_CLASS } from '../types';
import type { SuggestionGridProps } from '../types';


// #region Component

export const SuggestionGrid: React.FC<SuggestionGridProps> = ({
  total,
  filtered,
  pageItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isAdmin,
}) => {
  const t = useT();

  if (total === 0) {
    return (
      <Card className={CARD_CLASS}>
        <CardContent>
          <p className="text-sm text-magy-muted">{t('support.list.empty')}</p>
        </CardContent>
      </Card>
    );
  }

  if (filtered.length === 0) {
    return (
      <Card className={CARD_CLASS}>
        <CardContent>
          <p className="text-sm text-magy-muted">{t('support.filter.empty')}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Masonry>
        {pageItems.map((item) => (
          <SuggestionCard key={item.id} item={item} isAdmin={isAdmin} />
        ))}
      </Masonry>
      {filtered.length > pageSize && (
        <Pagination
          total={filtered.length}
          page={page}
          pageSize={pageSize}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          pageSizes={PAGE_SIZES}
          className="mt-4"
        />
      )}
    </>
  );
};

// #endregion
