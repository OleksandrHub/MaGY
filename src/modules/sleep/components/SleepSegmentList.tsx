import { XIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { formatDuration } from '@/utils/duration';
import type { SleepSegment } from '../types';
import { segmentMinutes } from '../utils';

interface SleepSegmentListProps {
  segments: SleepSegment[];
  onRemove: (segmentId: string) => void;
}

export const SleepSegmentList: React.FC<SleepSegmentListProps> = ({ segments, onRemove }) => {
  const t = useT();

  if (segments.length === 0) {
    return <p className="text-xs text-magy-muted">{t('sleep.empty')}</p>;
  }

  return (
    <ul className="flex flex-col gap-1">
      {segments.map((segment) => (
        <li key={segment.id} className="flex items-center gap-2 text-sm">
          <span className="tabular-nums text-magy-text">
            {segment.start}–{segment.end}
          </span>
          <span className="flex-1 text-xs text-magy-muted">{formatDuration(segmentMinutes(segment))}</span>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onRemove(segment.id)}
            aria-label={t('sleep.removeSegment')}
            className="text-magy-muted hover:text-magy-error-text"
          >
            <XIcon className="size-3.5" />
          </Button>
        </li>
      ))}
    </ul>
  );
};
