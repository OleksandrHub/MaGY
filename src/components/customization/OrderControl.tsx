import { ChevronDownIcon, ChevronUpIcon, GripVerticalIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { useDragReorder } from '@/hooks/useDragReorder';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { moveItem } from '@/utils/ordering';
import type { ChoiceItem } from '@/types/customization';

interface OrderControlProps {
  label: string;
  items: readonly ChoiceItem[];
  value: string[];
  onChange: (value: string[]) => void;
}

export const OrderControl: React.FC<OrderControlProps> = ({ label, items, value, onChange }) => {
  const t = useT();
  const labelKeyByValue = new Map(items.map((item) => [item.value, item.labelKey]));
  const moveTo = (fromIndex: number, toIndex: number) => onChange(moveItem(value, fromIndex, toIndex));
  const { draggedId, dropTargetId, getItemProps } = useDragReorder({
    onMove: (sourceId, targetId) => moveTo(value.indexOf(sourceId), value.indexOf(targetId)),
  });

  return (
    <div>
      <span className="text-xs text-magy-muted mb-2 block">{label}</span>
      <ol className="flex flex-col gap-1">
        {value.map((itemValue, index) => (
          <li
            key={itemValue}
            {...getItemProps(itemValue)}
            className={cn(
              'flex items-center gap-2 rounded-md bg-magy-surface-2 pl-2 pr-1 py-1 cursor-grab active:cursor-grabbing',
              draggedId === itemValue && 'opacity-40',
              dropTargetId === itemValue && 'ring-1 ring-magy-lime-primary'
            )}
          >
            <GripVerticalIcon className="size-4 shrink-0 text-magy-muted" />
            <span className="flex-1 text-sm text-magy-text truncate">
              {t(labelKeyByValue.get(itemValue) ?? itemValue)}
            </span>
            <Button
              variant="ghost"
              size="icon-xs"
              disabled={index === 0}
              onClick={() => moveTo(index, index - 1)}
              aria-label={t('customization.moveUp')}
              className="text-magy-muted hover:text-magy-lime-text"
            >
              <ChevronUpIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              disabled={index === value.length - 1}
              onClick={() => moveTo(index, index + 1)}
              aria-label={t('customization.moveDown')}
              className="text-magy-muted hover:text-magy-lime-text"
            >
              <ChevronDownIcon />
            </Button>
          </li>
        ))}
      </ol>
    </div>
  );
};
