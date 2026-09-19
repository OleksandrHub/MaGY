import type { Note } from '@/types';
import { matchesQueryFields } from '@/utils/search';
import { ALL_FILTER, NoteSort } from './types';
import type { NoteFilter, NoteGroups } from './types';

// #region Public API

export const emptyFilter = (): NoteFilter => ({
  query: '',
  projectId: ALL_FILTER,
  color: ALL_FILTER,
});

export const isFilterActive = (filter: NoteFilter): boolean =>
  filter.query.trim() !== '' ||
  filter.projectId !== ALL_FILTER ||
  filter.color !== ALL_FILTER;

export const filterNotes = (notes: Note[], filter: NoteFilter): Note[] =>
  notes.filter((note) => {
    if (filter.projectId !== ALL_FILTER && note.projectId !== filter.projectId) return false;
    if (filter.color !== ALL_FILTER && (note.color ?? 'default') !== filter.color) return false;
    return matchesQueryFields(note, filter.query, (item) => [item.title, item.contentMd]);
  });

export const sortNotes = (notes: Note[], sort: NoteSort): Note[] => {
  const copy = [...notes];
  if (sort === NoteSort.Title) {
    return copy.sort((a, b) => {
      const left = a.title?.trim() ?? '';
      const right = b.title?.trim() ?? '';
      if (left === '' || right === '') return left === right ? 0 : left === '' ? 1 : -1;
      return left.localeCompare(right, undefined, { sensitivity: 'base' });
    });
  }
  if (sort === NoteSort.Created) {
    return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
};

export const groupByPinned = (notes: Note[]): NoteGroups => ({
  pinned: notes.filter((note) => note.pinned),
  rest: notes.filter((note) => !note.pinned),
});

// A click that ends a text selection must not open the editor — see
// docs/dev/notes-editing.md.
export const hasTextSelection = (): boolean => {
  const selection = window.getSelection();
  return selection !== null && !selection.isCollapsed && selection.toString().trim() !== '';
};

export const noteExcerpt = (note: Note, limit: number): string => {
  const source = note.title?.trim() || note.contentMd.trim();
  return source.length > limit ? `${source.slice(0, limit)}…` : source;
};

// #endregion
