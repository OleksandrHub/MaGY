import { useState } from 'react';
import { toast } from 'sonner';
import { useT } from '@/i18n/useI18nStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const countHabitSeries = (seriesIds: (string | undefined)[]) => new Set(seriesIds.filter(Boolean)).size;

export const HabitMigrationSection: React.FC = () => {
  const t = useT();
  const [open, setOpen] = useState(false);
  const seriesCount = useTaskStore((state) =>
    countHabitSeries(state.tasks.filter((task) => task.type === 'HABIT' && !task.isArchived).map((task) => task.seriesId))
  );
  const exportData = useSettingsStore((state) => state.exportData);
  const convertHabits = useTaskStore((state) => state.convertHabits);

  if (seriesCount === 0) return null;

  const handleConvert = async () => {
    await exportData();
    const converted = convertHabits();
    setOpen(false);
    toast.success(t('settings.habits.migrate.done', { count: converted }));
  };

  return (
    <div className="flex flex-col gap-2 border-t border-magy-border pt-4">
      <p className="text-xs text-magy-muted">{t('settings.habits.migrate.description')}</p>
      <Button variant="outline" className="self-start" onClick={() => setOpen(true)}>
        {t('settings.habits.migrate.button', { count: seriesCount })}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('settings.habits.migrate.title')}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-magy-muted">{t('settings.habits.migrate.confirm', { count: seriesCount })}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('tasks.cancel')}
            </Button>
            <Button onClick={() => void handleConvert()}>{t('settings.habits.migrate.action')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
