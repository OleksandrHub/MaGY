import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FilterIcon, SearchIcon, RotateCcwIcon } from 'lucide-react';
import { isDateRangeActive } from '@/utils/dateRange';
import { DateField } from '@/components/DateField';
import {
  SUGGESTION_STATUSES,
  SUGGESTION_TYPES,
  FILTER_ALL,
  CARD_CLASS,
  INPUT_CLASS,
  SELECT_CLASS,
} from '../types';
import type { SupportToolbarProps, StatusFilter, TypeFilter } from '../types';

// #region Component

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
  dateRange,
  onDateRangeChange,
  onReset,
}) => {
  const t = useT();
  const hasActiveTools =
    search.trim() !== '' ||
    statusFilter !== FILTER_ALL ||
    typeFilter !== FILTER_ALL ||
    isDateRangeActive(dateRange);

  return (
    <Card className={CARD_CLASS}>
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
            className={`${INPUT_CLASS} pl-8 text-xs h-8`}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('support.filter.status')}</label>
            <select
              value={statusFilter}
              onChange={(e) => onStatusChange(e.target.value as StatusFilter)}
              className={SELECT_CLASS}
            >
              <option value={FILTER_ALL}>{t('support.filter.all')}</option>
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
              className={SELECT_CLASS}
            >
              <option value={FILTER_ALL}>{t('support.filter.all')}</option>
              {SUGGESTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`support.type.${type}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <DateField
            label={t('support.filter.dateFrom')}
            value={dateRange.from}
            placeholder={t('support.filter.dateAny')}
            max={dateRange.to || undefined}
            onChange={(from) => onDateRangeChange({ ...dateRange, from })}
          />
          <DateField
            label={t('support.filter.dateTo')}
            value={dateRange.to}
            placeholder={t('support.filter.dateAny')}
            min={dateRange.from || undefined}
            onChange={(to) => onDateRangeChange({ ...dateRange, to })}
          />
        </div>
      </CardContent>
    </Card>
  );
};

// #endregion
