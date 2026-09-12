import { useSettingsStore } from '../store/useSettingsStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { downloadCsv, datedFilename, escapeCsvCell, readFileAsText } from '@/utils/download';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CARD_CLASS } from '../constants';

/** 💾 Data & backup (Local-First): JSON backup, CSV export, full reset. */
export const DataCard: React.FC = () => {
  const t = useT();
  const exportData = useSettingsStore((state) => state.exportData);
  const importData = useSettingsStore((state) => state.importData);
  const clearAllData = useSettingsStore((state) => state.clearAllData);

  /** Exports tasks as a CSV file (for spreadsheets) without touching other data. */
  const exportTasksCsv = () => {
    const tasks = useTaskStore.getState().tasks;
    downloadCsv(
      datedFilename('magy-tasks', 'csv'),
      ['id', 'title', 'type', 'priority', 'dueDate', 'status', 'subtasks'],
      tasks.map((task) => [
        task.id,
        escapeCsvCell(task.title),
        task.type,
        task.priority,
        task.dueDate ?? '',
        task.isCompleted ? 'completed' : 'active',
        escapeCsvCell(task.subtasks.map((st) => st.title).join(' | ')),
      ])
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void readFileAsText(file).then((text) => importData(text));
    }
  };

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text">
          {t('settings.backup.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-xs text-magy-muted">{t('settings.backup.description')}</p>

        <div className="flex flex-wrap gap-4">
          <Button
            onClick={exportData}
            className="bg-magy-violet-primary! hover:bg-magy-violet-secondary! text-magy-dark-bg! font-bold"
          >
            {t('settings.backup.export')}
          </Button>

          <label className="cursor-pointer bg-magy-surface-2 hover:bg-magy-surface-hover border border-magy-border text-magy-text px-4 py-2 rounded-md font-bold text-sm flex items-center justify-center">
            {t('settings.backup.import')}
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          <Button
            onClick={exportTasksCsv}
            className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold"
          >
            {t('settings.backup.exportCsv')}
          </Button>

          <Button
            onClick={clearAllData}
            variant="destructive"
            className="bg-magy-error! text-magy-dark-bg! hover:bg-red-300! font-bold ml-auto"
          >
            {t('settings.backup.reset')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
