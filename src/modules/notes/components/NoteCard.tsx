import React, { useState } from 'react';
import type { Note, NoteColor } from '@/types';
import { useNoteStore } from '../store/useNoteStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { renderMarkdown } from '../markdown';
import { Button } from '@/components/ui/button';
import { PinIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { NoteModal } from './NoteModal';

/** Card surface per note color (translucent tint over the dark theme). */
export const NOTE_COLOR_CLASSES: Record<NoteColor, string> = {
  default: 'bg-magy-surface border-magy-border',
  lime: 'bg-lime-500/10 border-lime-400/30',
  violet: 'bg-violet-500/10 border-violet-400/30',
  teal: 'bg-teal-500/10 border-teal-400/30',
  warning: 'bg-yellow-500/10 border-yellow-400/30',
};

interface NoteCardProps {
  note: Note;
}

export const NoteCard: React.FC<NoteCardProps> = ({ note }) => {
  const { updateNote, deleteNote } = useNoteStore();
  const project = useProjectStore((state) =>
    state.projects.find((p) => p.id === note.projectId && !p.isArchived)
  );
  const task = useTaskStore((state) => state.tasks.find((t) => t.id === note.taskId));
  const t = useT();
  const [modalOpen, setModalOpen] = useState(false);
  const [focusContent, setFocusContent] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const html = note.contentMd ? renderMarkdown(note.contentMd) : '';

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      setTimeout(() => setConfirmingDelete(false), 2500);
      return;
    }
    deleteNote(note.id);
  };

  return (
    <article
      className={`border rounded-lg p-4 shadow-md text-magy-text transition-colors cursor-pointer hover:border-magy-lime-primary/50 ${NOTE_COLOR_CLASSES[note.color ?? 'default']}`}
      onClick={() => {
        setFocusContent(false);
        setModalOpen(true);
      }}
      aria-label={t('notes.view')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={(e) => {
              e.stopPropagation();
              updateNote(note.id, { pinned: !note.pinned });
            }}
            aria-label={note.pinned ? t('notes.unpin') : t('notes.pin')}
            title={note.pinned ? t('notes.unpin') : t('notes.pin')}
            className={
              note.pinned
                ? 'shrink-0 text-magy-lime-primary! hover:text-magy-lime-secondary!'
                : 'shrink-0 text-magy-muted hover:text-magy-lime-text'
            }
          >
            <PinIcon className="size-4" />
          </Button>
          <h3 className="font-heading text-base text-magy-lime-text break-words">
            {note.title}
          </h3>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={(e) => {
              e.stopPropagation();
              setFocusContent(true);
              setModalOpen(true);
            }}
            aria-label={t('notes.editAria')}
            className="text-magy-muted hover:text-magy-lime-text"
          >
            <PencilIcon className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleDelete}
            aria-label={t('notes.delete')}
            title={confirmingDelete ? t('notes.deleteConfirm') : t('notes.delete')}
            className={
              confirmingDelete
                ? 'text-magy-error-text! hover:text-magy-error-text! font-bold'
                : 'text-magy-muted hover:text-magy-error-text'
            }
          >
            <Trash2Icon className="size-4" />
          </Button>
        </div>
      </div>

      {html && (
        <div
          className="mt-2 text-sm leading-relaxed line-clamp-6 [&_a]:text-magy-lime-text [&_code]:bg-magy-surface-2 [&_code]:px-1 [&_code]:rounded [&_pre]:bg-magy-surface-2 [&_pre]:p-2 [&_pre]:rounded-md [&_pre]:overflow-x-auto [&_li]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}

      {(project || task) && (
        <div className="mt-3 flex flex-wrap gap-1">
          {project && (
            <span className="text-[11px] text-magy-muted bg-magy-surface-2 px-2 py-0.5 rounded-full">
              {project.emoji} {project.name}
            </span>
          )}
          {task && (
            <span className="text-[11px] text-magy-muted bg-magy-surface-2 px-2 py-0.5 rounded-full truncate max-w-[160px]">
              ☑ {task.title}
            </span>
          )}
        </div>
      )}

      {html && (
        <div className="mt-2 text-[11px] text-magy-muted/80 hover:text-magy-lime-text">
          {t('notes.viewFull')} →
        </div>
      )}

      <NoteModal
        note={note}
        open={modalOpen}
        onOpenChange={setModalOpen}
        focusContent={focusContent}
      />
    </article>
  );
};
