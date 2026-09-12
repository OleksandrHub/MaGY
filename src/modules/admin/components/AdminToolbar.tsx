import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SearchIcon, UsersIcon, CheckCircle2Icon, RotateCcwIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FILTERS } from '../constants';
import type { UserFilter } from '../types';

interface AdminToolbarProps {
  total: number;
  adminsCount: number;
  bannedCount: number;
  filteredCount: number;
  search: string;
  onSearchChange: (value: string) => void;
  filter: UserFilter;
  onFilterChange: (filter: UserFilter) => void;
  onReset: () => void;
  /** Whether to show the admin hint (signed-in user is admin). */
  showHint: boolean;
}

/** Toolbar: stats + user search + filters + reset. Full-width, above the grid. */
export const AdminToolbar: React.FC<AdminToolbarProps> = ({
  total,
  adminsCount,
  bannedCount,
  filteredCount,
  search,
  onSearchChange,
  filter,
  onFilterChange,
  onReset,
  showHint,
}) => {
  const t = useT();
  const hasActiveTools = search.trim() !== '' || filter !== 'ALL';

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text mb-6">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-violet-text flex items-center gap-2">
          <UsersIcon className="size-4 text-magy-violet-primary" />
          {t('admin.stats.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-28 rounded-lg bg-magy-surface-2 px-3 py-2.5">
            <p className="text-2xl font-heading text-magy-lime-text">{total}</p>
            <p className="text-xs text-magy-muted">{t('admin.stats.users')}</p>
          </div>
          <div className="flex-1 min-w-28 rounded-lg bg-magy-surface-2 px-3 py-2.5">
            <p className="text-2xl font-heading text-magy-violet-text">{adminsCount}</p>
            <p className="text-xs text-magy-muted">{t('admin.stats.admins')}</p>
          </div>
          <div className="flex-1 min-w-28 rounded-lg bg-magy-surface-2 px-3 py-2.5">
            <p className="text-2xl font-heading text-magy-error-text">{bannedCount}</p>
            <p className="text-xs text-magy-muted">{t('admin.stats.banned')}</p>
          </div>
        </div>

        <form onSubmit={(e) => e.preventDefault()} className="flex gap-2" role="search">
          <div className="relative flex-1">
            <SearchIcon className="size-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-magy-muted pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('admin.users.searchPlaceholder')}
              aria-label={t('admin.users.searchPlaceholder')}
              className="bg-magy-surface-2 border-magy-border text-magy-text pl-8"
            />
          </div>
          {hasActiveTools && (
            <Button
              type="button"
              variant="outline"
              onClick={onReset}
              className="border-magy-border text-magy-muted hover:text-magy-text shrink-0"
            >
              <RotateCcwIcon className="size-4" />
              {t('admin.users.reset')}
            </Button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => onFilterChange(value)}
              className={cn(
                'px-2.5 py-1.5 rounded-md text-xs border transition-colors cursor-pointer',
                filter === value
                  ? 'bg-magy-teal-primary text-magy-dark-bg border-magy-teal-primary font-bold'
                  : 'bg-magy-surface-2 text-magy-muted border-magy-border hover:text-magy-text'
              )}
            >
              {t(
                value === 'ADMINS'
                  ? 'admin.filter.admins'
                  : value === 'BANNED'
                    ? 'admin.filter.banned'
                    : 'admin.filter.all'
              )}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-magy-muted tabular-nums">
            {t('admin.users.results', { count: filteredCount, total })}
          </span>
        </div>

        {showHint && (
          <p className="text-[11px] text-magy-muted flex items-center gap-1">
            <CheckCircle2Icon className="size-3 text-magy-lime-primary" />
            {t('admin.users.hint')}
          </p>
        )}
      </CardContent>
    </Card>
  );
};
