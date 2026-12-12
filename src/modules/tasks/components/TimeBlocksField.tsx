import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TimeInput } from '@/components/TimeInput';
import { useT } from '@/i18n/useI18nStore';
import { formatDuration } from '@/utils/duration';
import { Checkbox } from '@/components/ui/checkbox';
import { breakBlocks, totalBlockMinutes, workBlocks } from '../utils';
import type { TimeBlocksFieldProps } from '../types';
import { PlusIcon, Trash2Icon } from 'lucide-react';

// #region Component

export const TimeBlocksField: React.FC<TimeBlocksFieldProps> = ({
  blocks,
  onChange,
  estimatedMinutes,
}) => {
  const t = useT();
  const total = totalBlockMinutes(workBlocks(blocks));
  const breakTotal = totalBlockMinutes(breakBlocks(blocks));

  const changeBlock = (blockId: string, changes: Partial<(typeof blocks)[number]>) =>
    onChange(blocks.map((item) => (item.id === blockId ? { ...item, ...changes } : item)));

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs text-magy-muted block">{t('blocks.title')}</label>
        {estimatedMinutes !== undefined && blocks.length > 0 && (
          <span className="text-xs text-magy-muted tabular-nums">
            {t('blocks.total', { sum: formatDuration(total), est: formatDuration(estimatedMinutes) })}
            {breakTotal > 0 && ` · ${t('blocks.breakTotal', { time: formatDuration(breakTotal) })}`}
          </span>
        )}
      </div>
      {blocks.map((block) => (
        <div key={block.id} className="flex items-center gap-2 mb-2">
          <TimeInput
            value={block.start}
            onChange={(value) =>
              onChange(blocks.map((item) => (item.id === block.id ? { ...item, start: value ?? '' } : item)))
            }
            aria-label={t('blocks.start')}
            className="bg-magy-surface-2 border-magy-border text-magy-text text-sm flex-1"
          />
          <Input
            type="number"
            min={1}
            value={block.minutes || ''}
            onChange={(e) =>
              onChange(
                blocks.map((item) =>
                  item.id === block.id
                    ? { ...item, minutes: e.target.value === '' ? 0 : Number(e.target.value) }
                    : item
                )
              )
            }
            aria-label={t('blocks.duration')}
            placeholder="240"
            className="bg-magy-surface-2 border-magy-border text-magy-text text-sm w-24"
          />
          <label className="flex items-center gap-1.5 text-xs text-magy-muted cursor-pointer shrink-0">
            <Checkbox
              checked={!!block.isBreak}
              onCheckedChange={(checked) => changeBlock(block.id, { isBreak: checked === true || undefined })}
              aria-label={t('blocks.isBreak')}
            />
            {t('blocks.isBreak')}
          </label>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onChange(blocks.filter((item) => item.id !== block.id))}
            aria-label={t('blocks.remove')}
            className="text-magy-error-text hover:text-magy-error-text shrink-0"
          >
            <Trash2Icon />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() =>
          onChange([...blocks, { id: crypto.randomUUID(), start: '', minutes: 0 }])
        }
        className="text-magy-teal-text text-xs hover:text-magy-teal-text p-0 h-auto"
      >
        <PlusIcon className="size-3.5 mr-1" />
        {t('blocks.add')}
      </Button>
    </div>
  );
};

// #endregion
