import type { NoteColor } from '@/types';

/**
 * Card surface per note color. The tints are strong enough to be clearly
 * visible on the dark theme (the old 10% tints looked black in practice).
 */
export const NOTE_COLOR_CLASSES: Record<NoteColor, string> = {
  default: 'bg-magy-surface border-magy-border',
  lime: 'bg-lime-400/25 border-lime-300/60',
  violet: 'bg-violet-400/25 border-violet-300/60',
  teal: 'bg-teal-400/25 border-teal-300/60',
  warning: 'bg-yellow-400/25 border-yellow-300/60',
};

/** Color swatches shown in the note modal footer. */
export const NOTE_COLOR_SWATCHES: { value: NoteColor; className: string }[] = [
  { value: 'default', className: 'bg-magy-surface-2 border border-magy-border' },
  { value: 'lime', className: 'bg-lime-400/70' },
  { value: 'violet', className: 'bg-violet-400/70' },
  { value: 'teal', className: 'bg-teal-400/70' },
  { value: 'warning', className: 'bg-yellow-400/70' },
];
