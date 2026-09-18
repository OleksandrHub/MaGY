import { useT } from '@/i18n/useI18nStore';
import { CHIP_ACTIVE_CLASS, CHIP_IDLE_CLASS } from '../types';
import type { TagFilterProps } from '../types';

// #region Internal helpers

const chipClass = (active: boolean): string =>
  `text-xs px-3 py-1 rounded-full border cursor-pointer transition-colors ${
    active ? CHIP_ACTIVE_CLASS : CHIP_IDLE_CLASS
  }`;

// #endregion

// #region Component

export const TagFilter: React.FC<TagFilterProps> = ({ tags, active, onChange }) => {
  const t = useT();

  return (
    <div className="flex flex-wrap items-center gap-1.5 mb-6">
      <button type="button" onClick={() => onChange(null)} className={chipClass(active === null)}>
        {t('blog.all')}
      </button>
      {tags.map((tag) => (
        <button
          key={tag}
          type="button"
          onClick={() => onChange(tag === active ? null : tag)}
          className={chipClass(tag === active)}
        >
          {tag}
        </button>
      ))}
    </div>
  );
};

// #endregion
