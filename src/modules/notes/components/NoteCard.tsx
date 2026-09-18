import React, { useState } from 'react';
import type { Note } from '@/types';
import { useNoteStore } from '../store/useNoteStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { renderMarkdown } from '../markdown';
import { Button } from '@/components/ui/button';
import { PinIcon, PencilIcon, Trash2Icon, Share2Icon } from 'lucide-react';
import { NoteModal } from './NoteModal';
import { NOTE_COLOR_CLASSES } from '../noteColors';
import { ShareEntityDialog } from '@/modules/community/components/ShareEntityDialog';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { ShareEntityType } from '@/types';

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
  const [shareOpen, setShareOpen] = useState(false);
  const communityEnabled = useCommunityEnabled();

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
          {communityEnabled && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={(e) => {
                e.stopPropagation();
                setShareOpen(true);
              }}
              aria-label={t('notes.shareAria')}
              title={t('notes.shareAria')}
              className="text-magy-muted hover:text-magy-violet-text"
            >
              <Share2Icon className="size-4" />
            </Button>
          )}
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
          className="mt-2 text-sm leading-relaxed line-clamp-6 [&_a]:text-magy-lime-text [&_code]:bg-magy-surface-2 [&_code]:px-1 [&_code]:rounded [&_pre]:bg-magy-surface-2 [&_pre]:p-2 [&_pre]:rounded-md [&_pre]:overflow-x-auto [&_li]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h1]:text-base [&_h1]:font-heading [&_h2]:text-sm [&_h2]:font-heading [&_h3]:text-sm [&_h3]:font-heading"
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

      {/* Mounted on demand: a wall of notes should not carry a hidden editor
          and share dialog per card. */}
      {modalOpen && (
        <NoteModal
          note={note}
          open
          onOpenChange={setModalOpen}
          focusContent={focusContent}
        />
      )}
      {communityEnabled && shareOpen && (
        <ShareEntityDialog
          open
          onOpenChange={setShareOpen}
          entityType={ShareEntityType.Note}
          entityId={note.id}
          entityTitle={note.title || note.contentMd.slice(0, 60)}
          entityEmoji={note.color === 'default' ? '📝' : '🎨'}
          entityContent={note.contentMd}
        />
      )}
    </article>
  );
};
