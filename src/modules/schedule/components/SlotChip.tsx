import { formatDuration } from '@/utils/duration';
import { minutesFromClock } from '@/modules/tasks/utils';
import { slotEnd, slotWorkMinutes } from '../utils';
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


const breakStyle = (slot: Slot, pause: NonNullable<Slot['breaks']>[number]): React.CSSProperties => {
  const offset = (minutesFromClock(pause.start) ?? 0) - (minutesFromClock(slot.start) ?? 0);
  return { top: `${(offset / slot.minutes) * 100}%`, height: `${(pause.minutes / slot.minutes) * 100}%` };
};

const COMPACT_SLOT_MINUTES = 60;

export const SlotChip: React.FC<SlotChipProps> = ({ slot, title, colorHex, onDragStart, onEdit, isPreview }) => {
  const time = `${slot.start}–${slotEnd(slot)} · ${formatDuration(slotWorkMinutes(slot))}`;
  const isCompact = slot.minutes < COMPACT_SLOT_MINUTES;

  return (
  <button
    type="button"
    draggable={!isPreview}
    onDragStart={onDragStart}
    onClick={onEdit}
    title={`${title} · ${time}`}
    className={cn(
      'relative flex h-full w-full overflow-hidden rounded-md border px-1.5 text-left text-xs cursor-pointer hover:brightness-110',
      isCompact ? 'flex-row items-center gap-1' : 'flex-col items-start py-1',
      isPreview ? 'border-2 border-dashed animate-pulse hover:animate-none hover:line-through' : 'border-dashed'
    )}
    style={{ borderColor: colorHex, backgroundColor: `color-mix(in srgb, ${colorHex} ${isPreview ? 7 : 13}%, transparent)` }}
  >
    {(slot.breaks ?? []).map((pause) => (
      <span
        key={pause.start}
        className="absolute inset-x-0 bg-[repeating-linear-gradient(45deg,transparent_0_4px,rgb(255_255_255/0.08)_4px_8px)] border-y border-dashed border-magy-border"
        style={breakStyle(slot, pause)}
        title={pause.start}
      />
    ))}
    <span className={cn('relative truncate font-semibold text-magy-text', isCompact ? 'shrink-0 max-w-full' : 'w-full')}>{title}</span>
    <span className="relative min-w-0 truncate tabular-nums text-magy-muted">{time}</span>
  </button>
  );
};
