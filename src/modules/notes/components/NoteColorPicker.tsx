import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { NOTE_COLOR_OPTIONS } from '../types';
import type { NoteColorPickerProps } from '../types';

// #region Component

export const NoteColorPicker: React.FC<NoteColorPickerProps> = ({ value, onChange }) => {
  const t = useT();

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={t('notes.colorLabel')}>
      {NOTE_COLOR_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-label={t(option.labelKey)}
          title={t(option.labelKey)}
          aria-pressed={value === option.value}
          className={cn(
            'size-5 rounded-full cursor-pointer transition-transform border border-magy-note-border-strong',
            option.swatchClass,
            value === option.value && 'ring-2 ring-offset-1 ring-magy-note-accent scale-110'
          )}
        />
      ))}
    </div>
  );
};

// #endregion
