import { formatDuration } from '@/utils/duration';
import { minutesFromClock, timeBlockEnd } from '@/modules/tasks/utils';
import type { Slot } from '../types';
import { cn } from '@/lib/utils';

interface SlotChipProps {
  slot: Slot;
  title: string;
  colorHex: string;
  onDragStart: (event: React.DragEvent) => void;
  onEdit: () => void;
  isPreview?: boolean;
}

const workMinutes = (slot: Slot) => slot.minutes - (slot.breaks ?? []).reduce((sum, pause) => sum + pause.minutes, 0);

const breakStyle = (slot: Slot, pause: NonNullable<Slot['breaks']>[number]): React.CSSProperties => {
  const offset = (minutesFromClock(pause.start) ?? 0) - (minutesFromClock(slot.start) ?? 0);
  return { top: `${(offset / slot.minutes) * 100}%`, height: `${(pause.minutes / slot.minutes) * 100}%` };
};

export const SlotChip: React.FC<SlotChipProps> = ({ slot, title, colorHex, onDragStart, onEdit, isPreview }) => (
  <button
    type="button"
    draggable={!isPreview}
    onDragStart={onDragStart}
    onClick={onEdit}
    className={cn(
      'relative flex h-full w-full flex-col items-start overflow-hidden rounded-md border px-1.5 py-1 text-left text-xs cursor-pointer hover:brightness-110',
      isPreview ? 'border-2 border-dashed animate-pulse hover:animate-none hover:line-through' : 'border-dashed'
    )}
    style={{ borderColor: colorHex, backgroundColor: `${colorHex}${isPreview ? '11' : '22'}` }}
  >
    {(slot.breaks ?? []).map((pause) => (
      <span
        key={pause.start}
        className="absolute inset-x-0 bg-[repeating-linear-gradient(45deg,transparent_0_4px,rgb(255_255_255/0.08)_4px_8px)] border-y border-dashed border-magy-border"
        style={breakStyle(slot, pause)}
        title={pause.start}
      />
    ))}
    <span className="relative w-full truncate font-semibold text-magy-text">{title}</span>
    <span className="relative tabular-nums text-magy-muted">
      {slot.start}–{timeBlockEnd(slot)} · {formatDuration(workMinutes(slot))}
    </span>
  </button>
);
