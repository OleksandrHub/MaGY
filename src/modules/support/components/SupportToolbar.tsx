import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FilterIcon, SearchIcon, RotateCcwIcon } from 'lucide-react';
import { SUGGESTION_STATUSES, SUGGESTION_TYPES } from '../constants';
import type { StatusFilter, TypeFilter } from '../types';

interface SupportToolbarProps {
  isAdmin: boolean;
  total: number;
  filteredCount: number;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusChange: (value: StatusFilter) => void;
  typeFilter: TypeFilter;
  onTypeChange: (value: TypeFilter) => void;
  onReset: () => void;
}

/** Toolbar: search + status/type filters + reset + counter. Full-width, above the grid. */
export const SupportToolbar: React.FC<SupportToolbarProps> = ({
  isAdmin,
  total,
  filteredCount,
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  typeFilter,
  onTypeChange,
  onReset,
}) => {
  const t = useT();
  const hasActiveTools = search.trim() !== '' || statusFilter !== 'ALL' || typeFilter !== 'ALL';

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardContent className="flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-magy-violet-text flex items-center gap-1.5">
            <FilterIcon className="size-4 text-magy-violet-primary" />
            {t(isAdmin ? 'support.list.titleAdmin' : 'support.list.title')}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
              {filteredCount} / {total}
            </Badge>
            {hasActiveTools && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onReset}
                className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
              >
                <RotateCcwIcon className="size-3.5" />
                {t('support.search.reset')}
              </Button>
            )}
          </div>
        </div>
        <div className="relative">
          <SearchIcon className="size-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-magy-muted pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('support.search.placeholder')}
            aria-label={t('support.search.placeholder')}
            className="bg-magy-surface-2 border-magy-border text-magy-text pl-8 text-xs h-8"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('support.filter.status')}</label>
            <select
              value={statusFilter}
              onChange={(e) => onStatusChange(e.target.value as StatusFilter)}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-1.5 text-xs text-magy-text"
            >
              <option value="ALL">{t('support.filter.all')}</option>
              {SUGGESTION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(`support.status.${status}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('support.filter.type')}</label>
            <select
              value={typeFilter}
              onChange={(e) => onTypeChange(e.target.value as TypeFilter)}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-1.5 text-xs text-magy-text"
            >
              <option value="ALL">{t('support.filter.all')}</option>
              {SUGGESTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`support.type.${type}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
