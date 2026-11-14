import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { NoteColor } from '@/types';
import { useNoteStore } from '../store/useNoteStore';
import { useT } from '@/i18n/useI18nStore';
import { renderMarkdown } from '@/lib/markdown';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PinIcon, CheckIcon, XIcon, PencilIcon, EyeIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NoteToolbar } from './NoteToolbar';
import { NoteColorPicker } from './NoteColorPicker';
import { NoteLinks } from './NoteLinks';
import { hasTextSelection } from '../utils';
import {
  AUTOSAVE_DELAY_MS,
  DEFAULT_NOTE_COLOR,
  MARKDOWN_FULL_CLASS,
  NOTE_COLOR_CLASSES,
  NOTE_SURFACE_TEXT_CLASS,
} from '../types';
import type { NoteModalProps, NoteUpdates } from '../types';

// #region Component

export const NoteModal: React.FC<NoteModalProps> = ({ note, open, onOpenChange, focusContent }) => {
  const t = useT();
  const addNote = useNoteStore((state) => state.addNote);
  const updateNote = useNoteStore((state) => state.updateNote);

  const [title, setTitle] = useState(note?.title ?? '');
  const [md, setMd] = useState(note?.contentMd ?? '');
  const [color, setColor] = useState<NoteColor>(note?.color ?? DEFAULT_NOTE_COLOR);
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const [projectId, setProjectId] = useState<string | undefined>(note?.projectId);
  const [taskId, setTaskId] = useState<string | undefined>(note?.taskId);
  const [editing, setEditing] = useState(Boolean(focusContent) || !note);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const buildData = useCallback(
    (): NoteUpdates => ({
      title: title.trim() === '' ? undefined : title.trim(),
      contentMd: md,
      color,
      pinned,
      projectId,
      taskId,
    }),
    [title, md, color, pinned, projectId, taskId]
  );

  const save = useCallback(() => {
    if (!note) return;
    updateNote(note.id, buildData(), { silent: true });
  }, [note, updateNote, buildData]);

  const scheduleSave = useCallback(() => {
    if (!note) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(save, AUTOSAVE_DELAY_MS);
  }, [note, save]);

  const close = useCallback(() => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    save();
    onOpenChange(false);
  }, [save, onOpenChange]);

  useEffect(() => {
    if (!editing) return;
    const area = areaRef.current;
    if (!area) return;
    area.focus();
    const end = area.value.length;
    area.setSelectionRange(end, end);
  }, [editing]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [close]);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    []
  );

  const replaceSelection = (build: (before: string, inner: string, after: string) => {
    next: string;
    from: number;
    to: number;
  }) => {
    const area = areaRef.current;
    if (!area) return;
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const { next, from, to } = build(md.slice(0, start), md.slice(start, end), md.slice(end));
    setMd(next);
    scheduleSave();
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(from, to);
    });
  };

  const wrap = (marker: string, sample = 'text') =>
    replaceSelection((before, inner, after) => {
      const body = inner || sample;
      return {
        next: `${before}${marker}${body}${marker}${after}`,
        from: before.length + marker.length,
        to: before.length + marker.length + body.length,
      };
    });

  const prefixLine = (prefix: string) => {
    const area = areaRef.current;
    if (!area) return;
    const start = area.selectionStart;
    const lineStart = md.lastIndexOf('\n', start - 1) + 1;
    const next = md.slice(0, lineStart) + prefix + md.slice(lineStart);
    const caret = lineStart + prefix.length;
    setMd(next);
    scheduleSave();
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(caret, caret);
    });
  };

  const insertLink = () =>
    replaceSelection((before, inner, after) => {
      const label = inner || t('notes.linkLabel');
      return {
        next: `${before}[${label}](https://)${after}`,
        from: before.length + label.length + 3,
        to: before.length + label.length + 11,
      };
    });

  const submit = () => {
    const data = buildData();
    if (note) updateNote(note.id, data);
    else addNote(data);
    onOpenChange(false);
  };

  if (!open) return null;

  const hasContent = title.trim() !== '' || md.trim() !== '';

  return (
    <div className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/50" onClick={close} aria-hidden="true" />

      {/* One scroll region only — see docs/dev/notes-editing.md. */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'relative flex flex-col w-full sm:max-w-3xl h-[100dvh] sm:h-[85vh] rounded-none sm:rounded-xl border-0 sm:border font-body shadow-xl',
          NOTE_SURFACE_TEXT_CLASS,
          NOTE_COLOR_CLASSES[color]
        )}
      >
        <div className="flex items-start gap-2 p-4 pb-2 shrink-0">
          <Input
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              scheduleSave();
            }}
            placeholder={t('notes.titlePlaceholder')}
            className="border-none bg-transparent text-xl font-heading text-magy-note-text placeholder:text-magy-note-muted px-1 py-0 h-auto shadow-none focus-visible:ring-0 flex-1 min-w-0"
          />
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setEditing((current) => !current)}
            aria-label={editing ? t('notes.preview') : t('notes.edit')}
            title={editing ? t('notes.preview') : t('notes.edit')}
            className="shrink-0 text-magy-note-muted hover:text-magy-note-text hover:bg-magy-note-hover"
          >
            {editing ? <EyeIcon className="size-4" /> : <PencilIcon className="size-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={close}
            aria-label={t('tasks.close')}
            className="shrink-0 text-magy-note-muted hover:text-magy-note-text hover:bg-magy-note-hover"
          >
            <XIcon className="size-4" />
          </Button>
        </div>

        {editing && (
          <div className="px-4 shrink-0">
            <NoteToolbar onWrap={wrap} onPrefix={prefixLine} onLink={insertLink} />
          </div>
        )}

        <div className={cn('flex-1 min-h-0 px-4 py-2', editing ? 'overflow-hidden' : 'overflow-y-auto')}>
          {editing ? (
            <textarea
              ref={areaRef}
              value={md}
              onChange={(event) => {
                setMd(event.target.value);
                scheduleSave();
              }}
              placeholder={t('notes.contentPlaceholder')}
              className="w-full h-full overflow-y-auto bg-transparent outline-none resize-none text-sm leading-relaxed font-body text-magy-note-text placeholder:text-magy-note-muted"
            />
          ) : (
            <div
              // A click that ends a selection must not start editing — see
              // docs/dev/notes-editing.md.
              onDoubleClick={() => {
                if (!hasTextSelection()) setEditing(true);
              }}
              title={t('notes.doubleClickToEdit')}
              className={cn('text-sm leading-relaxed select-text', MARKDOWN_FULL_CLASS)}
            >
              {md.trim() ? (
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(md) }} />
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="text-magy-note-muted cursor-text"
                >
                  {t('notes.contentPlaceholder')}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-magy-note-border-strong p-4 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col gap-3">
          <NoteLinks
            projectId={projectId}
            taskId={taskId}
            onProjectChange={(next) => {
              setProjectId(next);
              scheduleSave();
            }}
            onTaskChange={(next) => {
              setTaskId(next);
              scheduleSave();
            }}
          />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <NoteColorPicker
              value={color}
              onChange={(next) => {
                setColor(next);
                scheduleSave();
              }}
            />
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  setPinned((current) => !current);
                  scheduleSave();
                }}
                aria-label={pinned ? t('notes.unpin') : t('notes.pin')}
                title={pinned ? t('notes.unpin') : t('notes.pin')}
                className={cn(
                  'hover:bg-magy-note-hover',
                  pinned ? 'text-magy-note-accent!' : 'text-magy-note-muted hover:text-magy-note-text'
                )}
              >
                <PinIcon className="size-4" />
              </Button>
              <Button
                size="sm"
                onClick={submit}
                disabled={!hasContent}
                className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
              >
                <CheckIcon className="size-4" />
                {note ? t('notes.done') : t('notes.add')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// #endregion
