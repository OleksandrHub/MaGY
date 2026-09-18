import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { Pagination } from '@/components/ui/pagination';
import { Card, CardContent } from '@/components/ui/card';
import { ShieldCheckIcon } from 'lucide-react';
import { UserCard } from './UserCard';
import { PAGE_SIZES } from '../constants';
import type { UserGridProps } from '../types';


// #region Component

export const UserGrid: React.FC<UserGridProps> = ({
  total,
  filtered,
  pageItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  selfUid,
}) => {
  const t = useT();

  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        <ShieldCheckIcon className="size-4 text-magy-teal-primary" />
        <h3 className="text-lg font-heading text-magy-teal-text">{t('admin.users.title')}</h3>
      </div>
      {total === 0 ? (
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardContent className="py-6 text-center">
            <p className="text-sm text-magy-muted">{t('admin.users.empty')}</p>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardContent className="py-6 text-center">
            <p className="text-sm text-magy-muted">{t('admin.users.emptySearch')}</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Masonry>
            {pageItems.map((user) => (
              <UserCard key={user.uid} user={user} isSelf={user.uid === selfUid} />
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
      )}
    </>
  );
};

// #endregion
