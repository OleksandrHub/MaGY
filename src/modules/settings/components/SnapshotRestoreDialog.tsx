import { useT } from '@/i18n/useI18nStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import type { LocalTableName } from '@/lib/db';
import type { SyncSnapshotMeta } from '@/store/useSyncStore';
import { BUSY_LABEL } from '@/utils/ui';
import { COUNT_LABELS } from '../types';
import type { LocalSummary } from '../types';

interface SnapshotRestoreDialogProps {
  snapshot: SyncSnapshotMeta;
  local: LocalSummary | null;
  tables: LocalTableName[];
  fullRestore: boolean;
  partialTextKey?: string;
  busy: boolean;
  onToggleTable: (name: LocalTableName) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export const SnapshotRestoreDialog: React.FC<SnapshotRestoreDialogProps> = ({
  snapshot,
  local,
  tables,
  fullRestore,
  partialTextKey = 'settings.sync.restorePartialText',
  busy,
  onToggleTable,
  onCancel,
  onConfirm,
}) => {
  const t = useT();

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-teal-text">
            {t('settings.sync.restoreTitle', { device: snapshot.deviceName })}
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-magy-muted">
          {t(fullRestore ? 'settings.sync.restoreText' : partialTextKey)}
        </p>

        <div className="flex flex-col gap-1">
          <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 px-3 text-xs font-bold">
            <span className="text-magy-muted">{t('settings.sync.restorePick')}</span>
            <span className="text-magy-violet-text text-right">{t('settings.sync.thisDevice')}</span>
            <span className="text-magy-lime-text text-right">{t('settings.sync.snapshot')}</span>
          </div>
          {COUNT_LABELS.map(({ key, labelKey }) => (
            <label
              key={key}
              className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 rounded-lg bg-magy-surface-2 px-3 py-1.5 cursor-pointer"
            >
              <span className="flex items-center gap-2 text-sm text-magy-text min-w-0">
                <Checkbox
                  checked={tables.includes(key)}
                  onCheckedChange={() => onToggleTable(key)}
                  className="border-magy-teal-primary! data-[state=checked]:bg-magy-teal-primary! data-[state=checked]:text-magy-dark-bg! shrink-0"
                />
                <span className="truncate">{t(labelKey)}</span>
              </span>
              <span className="text-sm text-magy-violet-text text-right tabular-nums">
                {local?.counts[key] ?? '…'}
              </span>
              <span className="text-sm font-bold text-magy-lime-text text-right tabular-nums">
                {snapshot.counts?.[key] ?? 0}
              </span>
            </label>
          ))}
        </div>

        <DialogFooter className="mt-2">
          <Button type="button" variant="ghost" onClick={onCancel} className="text-magy-muted hover:text-magy-text">
            {t('delete.cancel')}
          </Button>
          <Button
            type="button"
            disabled={busy || tables.length === 0}
            onClick={onConfirm}
            className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold"
          >
            {busy ? BUSY_LABEL : t('settings.sync.restoreButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
