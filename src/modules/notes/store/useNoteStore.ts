import { create } from 'zustand';
import type { Note } from '@/types';
import { db } from '@/lib/db';

export type NoteUpdates = Partial<
  Pick<Note, 'title' | 'contentMd' | 'color' | 'pinned' | 'projectId' | 'taskId'>
>;

interface NoteState {
  notes: Note[];
  /** Loads notes from the Dexie `notes` table at startup. */
  init: () => Promise<void>;
  addNote: (draft: NoteUpdates) => void;
  updateNote: (id: string, updates: NoteUpdates) => void;
  deleteNote: (id: string) => void;
}

/**
 * Notes store backed by the Dexie `notes` table (Local-First).
 * Same pattern as tasks/projects: in-memory state for the UI, write-through
 * to IndexedDB on every mutation.
 */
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
      color: draft.color ?? 'default',
      pinned: draft.pinned ?? false,
      projectId: draft.projectId,
      taskId: draft.taskId,
      createdAt: now,
      updatedAt: now,
    };
    const notes = [note, ...get().notes];
    set({ notes });
    void db.notes.bulkPut(notes);
  },

  updateNote: (id, updates) => {
    const notes = get().notes.map((note) =>
      note.id === id ? { ...note, ...updates, updatedAt: new Date().toISOString() } : note
    );
    set({ notes });
    void db.notes.bulkPut(notes);
  },

  deleteNote: (id) => {
    const notes = get().notes.filter((note) => note.id !== id);
    set({ notes });
    void db.notes.bulkPut(notes);
  },
}));
