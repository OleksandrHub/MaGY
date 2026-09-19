import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PlusIcon } from 'lucide-react';
import { MilestoneRow } from './MilestoneRow';
import { INPUT_CLASS, MAX_MILESTONE_TITLE } from '../types';
import type { MilestoneListProps } from '../types';

// #region Component

export const MilestoneList: React.FC<MilestoneListProps> = ({ milestones, onToggle, onAdd }) => {
  const t = useT();
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);

  const submit = () => {
    const title = draft.trim();
    if (!title) {
      setAdding(false);
      return;
    }
    onAdd(title);
    setDraft('');
  };

  return (
    <div className="mt-3 flex flex-col gap-1.5">
      {milestones.map((milestone) => (
        <MilestoneRow key={milestone.id} milestone={milestone} onToggle={onToggle} />
      ))}

      {adding ? (
        <Input
          autoFocus
          value={draft}
          maxLength={MAX_MILESTONE_TITLE}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={submit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              submit();
            }
            if (event.key === 'Escape') {
              setDraft('');
              setAdding(false);
            }
          }}
          placeholder={t('goals.milestone.placeholder')}
          className={`${INPUT_CLASS} h-8 text-xs`}
        />
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setAdding(true)}
          className="h-7 justify-start px-1 text-xs text-magy-muted hover:text-magy-lime-text"
        >
          <PlusIcon className="size-3.5" />
          {t('goals.milestone.add')}
        </Button>
      )}
    </div>
  );
};

// #endregion
