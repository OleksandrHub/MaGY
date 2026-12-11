import { SlidersHorizontalIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { CustomizationSchema } from '@/types/customization';
import { CustomizationPanel } from './CustomizationPanel';

interface CustomizationPopoverProps {
  schema: CustomizationSchema;
  label?: string;
}

export const CustomizationPopover: React.FC<CustomizationPopoverProps> = ({ schema, label }) => {
  const t = useT();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size={label ? 'sm' : 'icon'}
          aria-label={label ?? t('customization.open')}
          title={t('customization.open')}
          className="text-magy-muted hover:text-magy-lime-text"
        >
          <SlidersHorizontalIcon />
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 bg-magy-surface border border-magy-border text-magy-text">
        <h3 className="font-heading text-base text-magy-lime-text mb-4">{t(schema.titleKey)}</h3>
        <CustomizationPanel schema={schema} />
      </PopoverContent>
    </Popover>
  );
};
