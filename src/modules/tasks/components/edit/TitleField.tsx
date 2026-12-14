import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';

interface TitleFieldProps {
  value: string;
  onChange: (value: string) => void;
  isInvalid?: boolean;
}

export const TitleField: React.FC<TitleFieldProps> = ({ value, onChange, isInvalid }) => {
  const t = useT();

  return (
    <textarea
      autoFocus
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/\n/g, ' '))}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        event.currentTarget.form?.requestSubmit();
      }}
      rows={1}
      aria-invalid={isInvalid}
      aria-label={t('create.titleLabel')}
      placeholder={t('create.titlePlaceholder')}
      className={cn(
        'w-full shrink-0 resize-none field-sizing-content bg-transparent text-2xl font-heading font-bold text-magy-text outline-none border-b focus:border-magy-lime-primary',
        isInvalid ? 'border-magy-error-text' : 'border-magy-border'
      )}
    />
  );
};
