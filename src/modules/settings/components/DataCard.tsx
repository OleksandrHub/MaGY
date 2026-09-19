import { useState } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { downloadCsv, datedFilename, escapeCsvCell, readFileAsText } from '@/utils/download';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ResetDataDialog } from './ResetDataDialog';
import { CARD_CLASS, TASK_CSV_COLUMNS, TASK_CSV_STATUS } from '../types';

// #region Component

export const DataCard: React.FC = () => {
  const t = useT();
  const exportData = useSettingsStore((state) => state.exportData);
  const importData = useSettingsStore((state) => state.importData);
  const [resetOpen, setResetOpen] = useState(false);

  const exportTasksCsv = () => {
    const tasks = useTaskStore.getState().tasks;
    downloadCsv(
      datedFilename('magy-tasks', 'csv'),
      TASK_CSV_COLUMNS,
      tasks.map((task) => [
        task.id,
        escapeCsvCell(task.title),
        task.type,
        task.priority,
        task.dueDate ?? '',
        task.isCompleted ? TASK_CSV_STATUS.Completed : TASK_CSV_STATUS.Active,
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
    <>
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
            onClick={() => setResetOpen(true)}
            variant="destructive"
            className="bg-magy-error! text-magy-dark-bg! hover:bg-red-300! font-bold ml-auto"
          >
            {t('settings.backup.reset')}
          </Button>
        </div>
      </CardContent>
      </Card>

      {resetOpen && (
        <ResetDataDialog
          open
          onOpenChange={(open) => {
            if (!open) setResetOpen(false);
          }}
        />
      )}
    </>
  );
};

// #endregion
