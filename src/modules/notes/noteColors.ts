import type { NoteColor } from '@/types';

/**
 * Card surface per note color. Solid (opaque) dark shades — the old
 * translucent tints looked black on the dark theme. These stay clearly
 * colored while keeping the light text readable.
 */
export const NOTE_COLOR_CLASSES: Record<NoteColor, string> = {
  default: 'bg-magy-surface border-magy-border',
  lime: 'bg-lime-900 border-lime-700/60',
  violet: 'bg-violet-900 border-violet-700/60',
  teal: 'bg-teal-900 border-teal-700/60',
  warning: 'bg-yellow-900 border-yellow-700/60',
};

/** Color swatches shown in the note modal footer. */
export const NOTE_COLOR_SWATCHES: { value: NoteColor; className: string }[] = [
  { value: 'default', className: 'bg-magy-surface-2 border border-magy-border' },
  { value: 'lime', className: 'bg-lime-500' },
  { value: 'violet', className: 'bg-violet-500' },
  { value: 'teal', className: 'bg-teal-500' },
  { value: 'warning', className: 'bg-yellow-500' },
];
