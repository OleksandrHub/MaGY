import { formatShortDateString } from '@/modules/tasks/dateUtils';
import { timeBlockEnd } from '@/modules/tasks/utils';
import type { SlotDraft } from '../types';

interface WizardProposalProps {
  drafts: SlotDraft[];
  titleOf?: (taskId: string) => string;
}

export const WizardProposal: React.FC<WizardProposalProps> = ({ drafts, titleOf }) => (
  <ul className="flex flex-col gap-1 rounded-lg border border-magy-border bg-magy-surface-2/40 p-3 text-sm max-h-60 overflow-y-auto">
    {[...drafts]
      .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start))
      .map((draft) => (
        <li key={`${draft.taskId}-${draft.date}-${draft.start}`} className="flex items-center gap-2">
          <span className="w-16 shrink-0 text-xs text-magy-muted">{formatShortDateString(draft.date)}</span>
          <span className="tabular-nums">
            {draft.start}–{timeBlockEnd(draft)}
          </span>
          {titleOf && <span className="flex-1 truncate text-magy-muted">{titleOf(draft.taskId)}</span>}
        </li>
      ))}
  </ul>
);
