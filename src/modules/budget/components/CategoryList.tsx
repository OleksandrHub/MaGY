import { useT } from '@/i18n/useI18nStore';
import { categoryEmoji, categoryLabel, moneyUAH } from '../utils';
import type { CategoryListProps } from '../types';

// #region Component

export const CategoryList: React.FC<CategoryListProps> = ({ totals, emptyLabel }) => {
  const t = useT();

  if (totals.length === 0) return <p className="text-sm text-magy-muted">{emptyLabel}</p>;

  return (
    <ul className="flex flex-col gap-2">
      {totals.map(({ category, total }) => (
        <li key={category} className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 text-magy-text">
            <span>{categoryEmoji(category)}</span>
            {categoryLabel(category, t)}
          </span>
          <span className="font-bold text-magy-text">{moneyUAH(total)}</span>
        </li>
      ))}
    </ul>
  );
};

// #endregion
