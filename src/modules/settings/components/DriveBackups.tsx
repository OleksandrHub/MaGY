import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LOCAL_TABLE_NAMES, type LocalTableName } from '@/lib/db';
import type { SyncSnapshotMeta } from '@/store/useSyncStore';
import { BACKUP_LABEL_MAX_LENGTH, BACKUP_RETENTION } from '@/sync/types';
import { BUSY_LABEL } from '@/utils/ui';
import { useDriveBackups } from '../hooks/useDriveBackups';
import { INPUT_CLASS, type LocalSummary } from '../types';
import { summarizeLocal } from '../localSummary';
import { SnapshotRestoreDialog } from './SnapshotRestoreDialog';
import { SnapshotRow } from './SnapshotRow';

export const DriveBackups: React.FC = () => {
  const t = useT();
  const { backups, busy, create, remove, restore } = useDriveBackups();
  const [selected, setSelected] = useState<SyncSnapshotMeta | null>(null);
  const [tables, setTables] = useState<LocalTableName[]>(LOCAL_TABLE_NAMES);
  const [localSummary, setLocalSummary] = useState<LocalSummary | null>(null);

  const [name, setName] = useState('');

  const fullRestore = tables.length === LOCAL_TABLE_NAMES.length;

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (await create(name.trim())) setName('');
  };

  const openRestore = async (snapshot: SyncSnapshotMeta) => {
    setSelected(snapshot);
    setTables(LOCAL_TABLE_NAMES);
    setLocalSummary(await summarizeLocal().catch(() => null));
  };

  const closeRestore = () => {
    setSelected(null);
    setLocalSummary(null);
  };

  const handleRestore = () => {
    if (!selected) return;
    closeRestore();
    void restore(selected.id, tables);
  };

  const handleDelete = (snapshot: SyncSnapshotMeta) => {
    if (confirm(t('sync.deleteConfirm'))) void remove(snapshot.id);
  };

  const toggleTable = (name: LocalTableName) =>
    setTables((current) => (current.includes(name) ? current.filter((table) => table !== name) : [...current, name]));

  return (
    <div className="flex flex-col gap-2">
      <div className="min-w-0">
        <p className="text-sm font-bold text-magy-text">{t('settings.sync.backupsTitle')}</p>
        <p className="text-xs text-magy-muted">{t('settings.sync.backupsHint', { count: BACKUP_RETENTION })}</p>
      </div>

      <form onSubmit={(event) => void handleCreate(event)} className="flex gap-2">
        <Input
          value={name}
          maxLength={BACKUP_LABEL_MAX_LENGTH}
          placeholder={t('settings.sync.backupName')}
          aria-label={t('settings.sync.backupName')}
          onChange={(event) => setName(event.target.value)}
          className={`${INPUT_CLASS} max-w-sm`}
        />
        <Button type="submit" variant="ghost" disabled={busy} className="text-magy-teal-text shrink-0">
          {busy ? BUSY_LABEL : t('settings.sync.backupNow')}
        </Button>
      </form>

      {backups === null && <p className="text-xs text-magy-muted">{t('settings.sync.loading')}</p>}
      {backups?.length === 0 && <p className="text-xs text-magy-muted">{t('settings.sync.backupsEmpty')}</p>}
      {backups?.map((backup) => (
        <SnapshotRow
          key={backup.id}
          snapshot={backup}
          restoreDisabled={busy}
          onRestore={(target) => void openRestore(target)}
          onDelete={handleDelete}
        />
      ))}

      {selected && (
        <SnapshotRestoreDialog
          snapshot={selected}
          local={localSummary}
          tables={tables}
          fullRestore={fullRestore}
          partialTextKey="settings.sync.backupPartialText"
          busy={busy}
          onToggleTable={toggleTable}
          onCancel={closeRestore}
          onConfirm={handleRestore}
        />
      )}
    </div>
  );
};
