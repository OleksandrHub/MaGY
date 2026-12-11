import { useT } from '@/i18n/useI18nStore';
import type { SleepSegment, SleepSegmentDraft } from '../types';
import { SleepSegmentRow } from './SleepSegmentRow';

interface SleepSegmentListProps {
  segments: SleepSegment[];
  onUpdate: (segmentId: string, draft: SleepSegmentDraft) => boolean;
  onRemove: (segmentId: string) => void;
}

export const SleepSegmentList: React.FC<SleepSegmentListProps> = ({ segments, onUpdate, onRemove }) => {
  const t = useT();

  if (segments.length === 0) {
    return <p className="text-xs text-magy-muted">{t('sleep.empty')}</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {segments.map((segment) => (
        <SleepSegmentRow
          key={segment.id}
          segment={segment}
          onUpdate={(draft) => onUpdate(segment.id, draft)}
          onRemove={() => onRemove(segment.id)}
        />
      ))}
    </ul>
  );
};
