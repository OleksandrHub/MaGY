import { useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { todayDateString } from '../../dateUtils';
import { DEFAULT_IMPORTANCE, priorityOfImportance } from '../../importance';

export const QuickAddTask: React.FC = () => {
  const t = useT();
  const addTask = useTaskStore((state) => state.addTask);
  const [title, setTitle] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const name = title.trim();
    if (!name) return;
    const priority = priorityOfImportance(DEFAULT_IMPORTANCE);
    addTask(name, 'ONE_TIME', priority, [], todayDateString(), undefined, undefined, undefined, undefined, DEFAULT_IMPORTANCE);
    setTitle('');
  };

  return (
    <form onSubmit={handleSubmit}>
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        aria-label={t('tasks.today.quickAdd')}
        placeholder={t('tasks.today.quickAdd')}
        className="h-12 bg-magy-surface border-magy-border text-magy-text"
      />
    </form>
  );
};
