import React, { useMemo } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { renderMarkdown } from '@/lib/markdown';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontalIcon, PinIcon, PinOffIcon, Trash2Icon, Share2Icon } from 'lucide-react';
import { cn } from '@/lib/utils';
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
      onClick={() => open(true)}
      className={cn(
        'border rounded-xl p-4 shadow-md transition-shadow hover:shadow-lg cursor-pointer',
        NOTE_SURFACE_TEXT_CLASS,
        NOTE_COLOR_CLASSES[note.color ?? DEFAULT_NOTE_COLOR],
        note.pinned && 'ring-2 ring-magy-lime-primary'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3
          className={cn(
            'font-heading text-base break-words min-w-0 line-clamp-2',
            note.title?.trim() ? NOTE_SURFACE_TEXT_CLASS : NOTE_SURFACE_MUTED_CLASS
          )}
        >
          {note.title?.trim() || t('notes.untitled')}
        </h3>
        <div className="flex items-center gap-1 shrink-0" onClick={(event) => event.stopPropagation()}>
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
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('notes.moreActions')}
                  title={t('notes.moreActions')}
                  className="text-magy-note-muted hover:text-magy-note-text hover:bg-magy-note-hover"
                />
              }
            >
              <MoreHorizontalIcon className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-40 bg-magy-surface border border-magy-border text-magy-text">
              {communityEnabled && (
                <DropdownMenuItem onClick={() => onShare(note)}>
                  <Share2Icon />
                  {t('notes.shareAria')}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem variant="destructive" onClick={() => onDelete(note)}>
                <Trash2Icon />
                {t('notes.delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {html && (
        <div
          className={cn(
            'mt-2 text-sm leading-relaxed line-clamp-6',
            MARKDOWN_PREVIEW_CLASS
          )}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}

      <NoteBadges projectId={note.projectId} taskId={note.taskId} pinned={note.pinned} />
    </article>
  );
};

// #endregion
