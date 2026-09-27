import React, { useMemo } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { renderMarkdown } from '@/lib/markdown';
import { Button } from '@/components/ui/button';
import { PinIcon, PinOffIcon, PencilIcon, Trash2Icon, Share2Icon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { truncateText } from '@/utils/format';
import { NoteBadges } from './NoteBadges';
import { hasTextSelection } from '../utils';
import {
  DEFAULT_NOTE_COLOR,
  MARKDOWN_PREVIEW_CLASS,
  NOTE_COLOR_CLASSES,
  NOTE_SURFACE_MUTED_CLASS,
  NOTE_SURFACE_TEXT_CLASS,
} from '../types';
import type { NoteCardProps } from '../types';

// #region Component

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  onOpen,
  onDelete,
  onShare,
  onTogglePin,
  communityEnabled,
}) => {
  const t = useT();
  const html = useMemo(
    () => (note.contentMd ? renderMarkdown(note.contentMd) : ''),
    [note.contentMd]
  );

  // A click that ends a selection must not open the note — see
  // docs/dev/notes-editing.md.
  const open = (focusContent: boolean) => {
    if (hasTextSelection()) return;
    onOpen(note, focusContent);
  };

  return (
    <article
      className={cn(
        'border rounded-lg p-4 shadow-md transition-shadow hover:shadow-lg',
        NOTE_SURFACE_TEXT_CLASS,
        NOTE_COLOR_CLASSES[note.color ?? DEFAULT_NOTE_COLOR],
        note.pinned && 'ring-2 ring-magy-lime-primary'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3
          className={cn(
            'font-heading text-base break-words min-w-0',
            note.title?.trim() ? NOTE_SURFACE_TEXT_CLASS : NOTE_SURFACE_MUTED_CLASS
          )}
        >
          {truncateText(note.title?.trim() || t('notes.untitled'))}
        </h3>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onTogglePin(note)}
            aria-label={note.pinned ? t('notes.unpin') : t('notes.pin')}
            title={note.pinned ? t('notes.unpin') : t('notes.pin')}
            className={cn(
              'hover:bg-magy-note-hover',
              note.pinned
                ? 'text-magy-note-accent!'
                : 'text-magy-note-muted hover:text-magy-note-text'
            )}
          >
            {note.pinned ? <PinOffIcon className="size-4" /> : <PinIcon className="size-4" />}
          </Button>
          {communityEnabled && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onShare(note)}
              aria-label={t('notes.shareAria')}
              title={t('notes.shareAria')}
              className="text-magy-note-muted hover:text-magy-note-text hover:bg-magy-note-hover"
            >
              <Share2Icon className="size-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onOpen(note, true)}
            aria-label={t('notes.editAria')}
            title={t('notes.editAria')}
            className="text-magy-note-muted hover:text-magy-note-text hover:bg-magy-note-hover"
          >
            <PencilIcon className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onDelete(note)}
            aria-label={t('notes.delete')}
            title={t('notes.delete')}
            className="text-magy-note-muted hover:text-magy-note-danger hover:bg-magy-note-hover"
          >
            <Trash2Icon className="size-4" />
          </Button>
        </div>
      </div>

      {html && (
        <div
          onDoubleClick={() => open(false)}
          className={cn(
            'mt-2 text-sm leading-relaxed line-clamp-6 select-text cursor-text',
            MARKDOWN_PREVIEW_CLASS
          )}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}

      <NoteBadges projectId={note.projectId} taskId={note.taskId} pinned={note.pinned} />

      <button
        type="button"
        onClick={() => open(false)}
        className="mt-2 text-[11px] text-magy-note-muted hover:text-magy-note-text cursor-pointer underline"
      >
        {t('notes.viewFull')} →
      </button>
    </article>
  );
};

// #endregion
