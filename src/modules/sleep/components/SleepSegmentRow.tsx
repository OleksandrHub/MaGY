import { useState } from 'react';
import { XIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { TimeInput } from '@/components/TimeInput';
import { formatDuration } from '@/utils/duration';
import type { SleepSegment, SleepSegmentDraft } from '../types';
import { segmentMinutes } from '../utils';

interface SleepSegmentRowProps {
  segment: SleepSegment;
  onUpdate: (draft: SleepSegmentDraft) => boolean;
  onRemove: () => void;
}

const INPUT_CLASS = 'w-20 h-8 text-center';

export const SleepSegmentRow: React.FC<SleepSegmentRowProps> = ({ segment, onUpdate, onRemove }) => {
  const t = useT();
  const [hasError, setHasError] = useState(false);

  const change = (draft: SleepSegmentDraft) => setHasError(!onUpdate(draft));

  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-sm">
        <TimeInput
          value={segment.start}
          onChange={(start) => start && change({ start, end: segment.end })}
          aria-label={t('sleep.from')}
          className={INPUT_CLASS}
        />
        <span className="text-magy-muted">–</span>
        <TimeInput
          value={segment.end}
          onChange={(end) => end && change({ start: segment.start, end })}
          aria-label={t('sleep.to')}
          className={INPUT_CLASS}
        />
        <span className="flex-1 text-xs text-magy-muted">{formatDuration(segmentMinutes(segment))}</span>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onRemove}
          aria-label={t('sleep.removeSegment')}
          className="text-magy-muted hover:text-magy-error-text"
        >
          <XIcon className="size-3.5" />
        </Button>
      </div>
      {hasError && <p className="text-xs text-magy-error-text">{t('sleep.invalidSegment')}</p>}
    </li>
  );
};
