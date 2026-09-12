import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { Pagination } from '@/components/ui/pagination';
import { Card, CardContent } from '@/components/ui/card';
import { ShieldCheckIcon } from 'lucide-react';
import { UserCard } from './UserCard';
import { PAGE_SIZES } from '../constants';
import type { AdminUserRow } from '../types';

interface UserGridProps {
  /** Full live list (for the "empty portal" state). */
  total: number;
  /** Items after toolbar filters + search. */
  filtered: AdminUserRow[];
  /** Current page slice of `filtered`. */
  pageItems: AdminUserRow[];
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  selfUid?: string;
}

/** User list — its own Masonry grid with pagination. */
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
