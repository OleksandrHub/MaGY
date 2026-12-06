import { PipetteIcon, SunMoonIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { THEME_COLOR } from '@/types/customization';

const SWATCH_CLASS =
  'size-7 rounded-full border border-magy-border cursor-pointer flex items-center justify-center transition-shadow';
const SELECTED_SWATCH_CLASS = 'ring-2 ring-magy-lime-primary ring-offset-2 ring-offset-magy-surface';
const CUSTOM_PICKER_FALLBACK = '#808080';

interface ColorControlProps {
  id: string;
  label: string;
  palette: readonly string[];
  value: string;
  onChange: (value: string) => void;
}

export const ColorControl: React.FC<ColorControlProps> = ({ id, label, palette, value, onChange }) => {
  const t = useT();
  const isThemeColor = value === THEME_COLOR;
  const isCustomColor = !isThemeColor && !palette.includes(value);

  return (
    <div>
      <span className="text-sm text-magy-text mb-2 block">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={isThemeColor}
          onClick={() => onChange(THEME_COLOR)}
          title={t('customization.color.theme')}
          aria-label={t('customization.color.theme')}
          className={cn(SWATCH_CLASS, 'bg-magy-surface-2 text-magy-muted', isThemeColor && SELECTED_SWATCH_CLASS)}
        >
          <SunMoonIcon className="size-3.5" />
        </button>
        {palette.map((color) => (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={value === color}
            onClick={() => onChange(color)}
            title={color}
            aria-label={color}
            style={{ backgroundColor: color }}
            className={cn(SWATCH_CLASS, value === color && SELECTED_SWATCH_CLASS)}
          />
        ))}
        <label
          htmlFor={id}
          title={t('customization.color.custom')}
          style={isCustomColor ? { backgroundColor: value } : undefined}
          className={cn(SWATCH_CLASS, 'relative bg-magy-surface-2 text-magy-muted', isCustomColor && SELECTED_SWATCH_CLASS)}
        >
          {!isCustomColor && <PipetteIcon className="size-3.5" />}
          <input
            id={id}
            type="color"
            value={isCustomColor ? value : CUSTOM_PICKER_FALLBACK}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
            aria-label={t('customization.color.custom')}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
};
