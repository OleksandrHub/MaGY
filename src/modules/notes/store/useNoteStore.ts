import { create } from 'zustand';
import { toast } from 'sonner';
import type { Note } from '@/types';
import { db } from '@/lib/db';
import { t } from '@/utils/i18n';
import { DEFAULT_NOTE_COLOR } from '../types';
import type { NoteUpdates } from '../types';

// #region Types

interface NoteState {
  notes: Note[];
  init: () => Promise<void>;
  addNote: (draft: NoteUpdates) => void;
  updateNote: (id: string, updates: NoteUpdates, opts?: { silent?: boolean }) => void;
  togglePin: (id: string) => void;
  deleteNote: (id: string) => void;
}

// #endregion

// #region Store

export const useNoteStore = create<NoteState>((set, get) => ({
  notes: [],

  init: async () => {
    const notes = await db.notes.toArray();
    set({ notes });
  },

  addNote: (draft) => {
    const now = new Date().toISOString();
    const note: Note = {
      id: crypto.randomUUID(),
      title: draft.title,
      contentMd: draft.contentMd ?? '',
      color: draft.color ?? DEFAULT_NOTE_COLOR,
      pinned: draft.pinned ?? false,
      projectId: draft.projectId,
      taskId: draft.taskId,
      createdAt: now,
      updatedAt: now,
    };
    set({ notes: [note, ...get().notes] });
    void db.notes.put(note);
    toast.success(t('toast.noteCreated'));
  },

  updateNote: (id, updates, opts) => {
    let saved: Note | undefined;
    const notes = get().notes.map((note) => {
      if (note.id !== id) return note;
      saved = { ...note, ...updates, updatedAt: new Date().toISOString() };
      return saved;
    });
    if (!saved) return;
    set({ notes });
    void db.notes.put(saved);
    if (!opts?.silent) toast.success(t('toast.noteUpdated'));
  },

  togglePin: (id) => {
    const current = get().notes.find((note) => note.id === id);
    if (!current) return;
    get().updateNote(id, { pinned: !current.pinned }, { silent: true });
    toast.success(t(current.pinned ? 'toast.noteUnpinned' : 'toast.notePinned'));
  },

  deleteNote: (id) => {
    set({ notes: get().notes.filter((note) => note.id !== id) });
    void db.notes.delete(id);
    toast.success(t('toast.noteDeleted'));
  },
}));

// #endregion
