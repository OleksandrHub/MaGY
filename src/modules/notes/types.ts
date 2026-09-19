import { NoteColor } from '@/types';
import type { Note } from '@/types';

// #region Types

export type NoteUpdates = Partial<
  Pick<Note, 'title' | 'contentMd' | 'color' | 'pinned' | 'projectId' | 'taskId'>
>;

export type NoteSort = (typeof NoteSort)[keyof typeof NoteSort];

export interface NoteColorOption {
  value: NoteColor;
  swatchClass: string;
  labelKey: string;
}

export interface NoteGroups {
  pinned: Note[];
  rest: Note[];
}

export interface NoteFilter {
  query: string;
  projectId: string;
  color: string;
}

// #endregion

// #region Constants

export const NoteSort = {
  Updated: 'updated',
  Created: 'created',
  Title: 'title',
} as const;

export const NOTE_SORTS: NoteSort[] = [NoteSort.Updated, NoteSort.Created, NoteSort.Title];

export const NOTE_SORT_LABEL_KEY: Record<NoteSort, string> = {
  [NoteSort.Updated]: 'notes.sort.updated',
  [NoteSort.Created]: 'notes.sort.created',
  [NoteSort.Title]: 'notes.sort.title',
};

export const NOTE_COLOR_CLASSES: Record<NoteColor, string> = {
  [NoteColor.Default]: 'bg-magy-note-default border-magy-note-default-border',
  [NoteColor.Lime]: 'bg-magy-note-lime border-magy-note-lime-border',
  [NoteColor.Violet]: 'bg-magy-note-violet border-magy-note-violet-border',
  [NoteColor.Teal]: 'bg-magy-note-teal border-magy-note-teal-border',
  [NoteColor.Amber]: 'bg-magy-note-amber border-magy-note-amber-border',
  [NoteColor.Rose]: 'bg-magy-note-rose border-magy-note-rose-border',
};

export const NOTE_COLOR_OPTIONS: NoteColorOption[] = [
  {
    value: NoteColor.Default,
    swatchClass: 'bg-magy-note-default',
    labelKey: 'notes.color.default',
  },
  {
    value: NoteColor.Lime,
    swatchClass: 'bg-magy-note-lime',
    labelKey: 'notes.color.lime',
  },
  {
    value: NoteColor.Violet,
    swatchClass: 'bg-magy-note-violet',
    labelKey: 'notes.color.violet',
  },
  {
    value: NoteColor.Teal,
    swatchClass: 'bg-magy-note-teal',
    labelKey: 'notes.color.teal',
  },
  {
    value: NoteColor.Amber,
    swatchClass: 'bg-magy-note-amber',
    labelKey: 'notes.color.amber',
  },
  {
    value: NoteColor.Rose,
    swatchClass: 'bg-magy-note-rose',
    labelKey: 'notes.color.rose',
  },
];

export const ALL_FILTER = 'all';

export const DEFAULT_NOTE_COLOR: NoteColor = NoteColor.Default;

export const AUTOSAVE_DELAY_MS = 600;

export const PREVIEW_CLAMP_LINES = 6;

export const DELETE_EXCERPT_LENGTH = 60;

export const SHARE_EXCERPT_LENGTH = 60;

export const MARKDOWN_PREVIEW_CLASS =
  '[&_a]:text-magy-note-link [&_a]:underline [&_code]:bg-magy-note-code [&_code]:px-1 [&_code]:rounded [&_pre]:bg-magy-note-code [&_pre]:p-2 [&_pre]:rounded-md [&_pre]:overflow-x-auto [&_li]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h1]:text-base [&_h1]:font-heading [&_h2]:text-sm [&_h2]:font-heading [&_h3]:text-sm [&_h3]:font-heading';

export const MARKDOWN_FULL_CLASS =
  'break-words [overflow-wrap:anywhere] [&_a]:text-magy-note-link [&_a]:underline [&_a]:break-all [&_code]:bg-magy-note-code [&_code]:px-1 [&_code]:rounded [&_code]:break-all [&_pre]:bg-magy-note-code [&_pre]:p-3 [&_pre]:rounded-md [&_pre]:overflow-x-auto [&_li]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-magy-note-border-strong [&_blockquote]:pl-3 [&_blockquote]:text-magy-note-muted [&_h1]:text-xl [&_h1]:font-heading [&_h2]:text-lg [&_h2]:font-heading [&_h3]:text-base [&_h3]:font-heading [&_table]:w-full [&_td]:border [&_td]:border-magy-note-border-strong [&_td]:p-1.5 [&_th]:border [&_th]:border-magy-note-border-strong [&_th]:p-1.5';

export const SELECT_CLASS =
  'bg-magy-surface border border-magy-border rounded-md p-1.5 text-sm text-magy-text';

// The modal footer sits on the paper panel, so its selects cannot use the
// theme surface tokens — see docs/dev/notes-editing.md.
export const NOTE_SELECT_CLASS =
  'bg-magy-note-field border border-magy-note-border-strong rounded-md p-2 text-sm text-magy-note-text w-full';

// Note cards are paper in both themes, so the text on them is dark in both —
// see docs/dev/notes-editing.md.
export const NOTE_SURFACE_TEXT_CLASS = 'text-magy-note-text';

export const NOTE_SURFACE_MUTED_CLASS = 'text-magy-note-muted';

// #endregion

// #region Props

export interface NoteCardProps {
  note: Note;
  onOpen: (note: Note, focusContent: boolean) => void;
  onDelete: (note: Note) => void;
  onShare: (note: Note) => void;
  onTogglePin: (note: Note) => void;
  communityEnabled: boolean;
}

export interface NoteModalProps {
  note?: Note;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  focusContent?: boolean;
}

export interface NoteToolbarProps {
  onWrap: (marker: string, sample?: string) => void;
  onPrefix: (prefix: string) => void;
  onLink: () => void;
}

export interface NoteFiltersProps {
  filter: NoteFilter;
  sort: NoteSort;
  projects: { id: string; name: string; emoji: string }[];
  onFilterChange: (filter: NoteFilter) => void;
  onSortChange: (sort: NoteSort) => void;
  resultCount: number;
  totalCount: number;
}

export interface NoteColorPickerProps {
  value: NoteColor;
  onChange: (color: NoteColor) => void;
}

export interface NoteLinksProps {
  projectId?: string;
  taskId?: string;
  onProjectChange: (projectId?: string) => void;
  onTaskChange: (taskId?: string) => void;
}

export interface NoteBadgesProps {
  projectId?: string;
  taskId?: string;
  pinned?: boolean;
}

export interface DeleteNoteDialogProps {
  note?: Note;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface NoteSectionProps {
  titleKey: string;
  count: number;
  children: React.ReactNode;
}

// #endregion
