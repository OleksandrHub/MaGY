import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { makeMilestone, reorderMilestones } from '../utils';
import { INPUT_CLASS, MAX_MILESTONE_TITLE } from '../types';
import type { MilestoneEditorProps } from '../types';

// #region Component

export const MilestoneEditor: React.FC<MilestoneEditorProps> = ({ milestones, onChange }) => {
  const t = useT();
  const [draft, setDraft] = useState('');

  const add = () => {
    const title = draft.trim();
    if (!title) return;
    onChange([...milestones, makeMilestone(title, milestones.length)]);
    setDraft('');
  };

  const remove = (id: string) =>
    onChange(reorderMilestones(milestones.filter((milestone) => milestone.id !== id)));

  return (
    <div>
      <label className="text-xs text-magy-muted mb-2 block">{t('goals.milestone.label')}</label>

      {milestones.length > 0 && (
        <div className="flex flex-col gap-1 mb-2 max-h-40 overflow-y-auto pr-1">
          {milestones.map((milestone) => (
            <div
              key={milestone.id}
              className="flex items-center justify-between gap-2 rounded-md bg-magy-surface-2 px-2.5 py-1.5"
            >
              <span className="text-xs text-magy-text truncate">{milestone.title}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => remove(milestone.id)}
                aria-label={t('goals.milestone.removeAria')}
                className="text-magy-muted hover:text-magy-error-text shrink-0"
              >
                <Trash2Icon />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-1.5">
        <Input
          value={draft}
          maxLength={MAX_MILESTONE_TITLE}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            add();
          }}
          placeholder={t('goals.milestone.placeholder')}
          className={`${INPUT_CLASS} h-9 text-sm`}
        />
        <Button
          type="button"
          variant="outline"
          onClick={add}
          className="h-9 shrink-0 border-magy-border text-magy-muted hover:text-magy-text"
        >
          <PlusIcon className="size-4" />
        </Button>
      </div>
      <p className="text-[11px] text-magy-muted mt-1.5">{t('goals.milestone.hint')}</p>
    </div>
  );
};

// #endregion
