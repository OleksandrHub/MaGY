import { formatDuration } from '@/utils/duration';
import { timeBlockEnd } from '@/modules/tasks/utils';
import type { Slot } from '../types';

interface SlotChipProps {
  slot: Slot;
  title: string;
  colorHex: string;
  onDragStart: (event: React.DragEvent) => void;
  onEdit: () => void;
}

export const SlotChip: React.FC<SlotChipProps> = ({ slot, title, colorHex, onDragStart, onEdit }) => (
  <button
    type="button"
    draggable
    onDragStart={onDragStart}
    onClick={onEdit}
    className="flex h-full w-full flex-col items-start overflow-hidden rounded-md border border-dashed px-1.5 py-1 text-left text-xs cursor-pointer hover:brightness-110"
    style={{ borderColor: colorHex, backgroundColor: `${colorHex}22` }}
  >
    <span className="w-full truncate font-semibold text-magy-text">{title}</span>
    <span className="tabular-nums text-magy-muted">
      {slot.start}–{timeBlockEnd(slot)} · {formatDuration(slot.minutes)}
    </span>
  </button>
);
