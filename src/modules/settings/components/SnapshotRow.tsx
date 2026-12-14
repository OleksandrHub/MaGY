import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { formatDateTime24 } from '@/lib/formatDateTime';
import { Button } from '@/components/ui/button';
import { sumCounts } from '@/sync/counts';
import type { SyncSnapshotMeta } from '@/sync/types';

interface SnapshotRowProps {
  snapshot: SyncSnapshotMeta;
  restoreDisabled: boolean;
  onRestore: (snapshot: SyncSnapshotMeta) => void;
  onDelete: (snapshot: SyncSnapshotMeta) => void;
}

export const SnapshotRow: React.FC<SnapshotRowProps> = ({ snapshot, restoreDisabled, onRestore, onDelete }) => {
  const t = useT();
  const language = useI18nStore((state) => state.language);

  const pushedAt = snapshot.pushedAt ? formatDateTime24(new Date(snapshot.pushedAt), language) : '';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-magy-surface-2 border border-magy-border px-3 py-2">
      <div className="flex flex-col min-w-0">
        <span className="text-sm font-bold text-magy-text truncate">{snapshot.deviceName}</span>
        <span className="text-xs text-magy-muted">
          {pushedAt}
          {' · '}
          {t('settings.sync.items', { count: sumCounts(snapshot.counts) })}
        </span>
      </div>
      <div className="flex gap-2 shrink-0">
        <Button
          size="sm"
          variant="ghost"
          disabled={restoreDisabled}
          onClick={() => onRestore(snapshot)}
          className="text-magy-teal-text hover:text-magy-teal-text"
        >
          {t('settings.sync.restore')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onDelete(snapshot)}
          className="text-magy-error-text hover:text-magy-error-text"
        >
          {t('settings.sync.delete')}
        </Button>
      </div>
    </div>
  );
};
