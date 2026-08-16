import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Note, NoteColor } from '@/types';
import { useNoteStore } from '../store/useNoteStore';
import type { NoteUpdates } from '../store/useNoteStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { renderMarkdown } from '../markdown';
import TurndownService from 'turndown';
import { NOTE_COLOR_CLASSES, NOTE_COLOR_SWATCHES } from '../noteColors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  BoldIcon,
  ItalicIcon,
  ListIcon,
  ListOrderedIcon,
  Heading1Icon,
  Heading2Icon,
  CodeIcon,
  QuoteIcon,
  LinkIcon,
  PinIcon,
  CheckIcon,
  XIcon,
} from 'lucide-react';



/** HTML → Markdown converter used to persist content edited in place. */
const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
});

interface NoteModalProps {
  /** Existing note to edit. Omit (or pass undefined) in create mode. */
  note?: Note;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Focus the content editor immediately when the modal opens. */
  focusContent?: boolean;
}

export const NoteModal: React.FC<NoteModalProps> = ({ note, open, onOpenChange, focusContent }) => {
  const { addNote, updateNote } = useNoteStore();
  // Select stable references; filter outside the selector to avoid re-render loops.
  const allProjects = useProjectStore((state) => state.projects);
  const projects = allProjects.filter((p) => !p.isArchived);
  const tasks = useTaskStore((state) => state.tasks);
  const t = useT();

  const [title, setTitle] = useState(note?.title ?? '');
  const [color, setColor] = useState<NoteColor>(note?.color ?? 'default');
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const [projectId, setProjectId] = useState<string | undefined>(note?.projectId);
  const [taskId, setTaskId] = useState<string | undefined>(note?.taskId);
  const editorRef = useRef<HTMLDivElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hasContent, setHasContent] = useState(false);

  const project = projects.find((p) => p.id === projectId && !p.isArchived);
  const task = tasks.find((x) => x.id === taskId);

  /**
   * Build the note payload from the current editor state.
   *
   * The editor is contentEditable, so formatting done via the toolbar is real
   * HTML and is converted straight to Markdown. But a user may also type raw
   * Markdown (`## Heading`, `- item`) as plain text — in that case the text is
   * rendered to HTML first so the raw syntax actually becomes a heading or a
   * list instead of staying literal forever.
   */
  const buildData = useCallback((): NoteUpdates => {
    const editor = editorRef.current;
    let md = '';
    if (editor) {
      const html = editor.innerHTML;
      const hasStructure = /<(h[1-6]|ul|ol|li|blockquote|pre|strong|b|em|i|a|code)\b/i.test(html);
      if (hasStructure) {
        md = turndown.turndown(html);
      } else {
        const text = editor.innerText;
        md = text.trim() === '' ? '' : turndown.turndown(renderMarkdown(text));
      }
      md = md.trim();
    }
    return {
      title: title.trim() === '' ? undefined : title.trim(),
      contentMd: md,
      color,
      pinned,
      projectId,
      taskId,
    };
  }, [title, color, pinned, projectId, taskId]);

  /** Persist changes while editing an existing note (auto-save: no toast).
   * No-op in create mode — a new note is only created via the submit button. */
  const save = useCallback(() => {
    if (!note) return;
    updateNote(note.id, buildData(), { silent: true });
  }, [note, updateNote, buildData]);

  /** Create a new note (create mode) or persist edits (edit mode, with toast). */
  const submit = useCallback(() => {
    const data = buildData();
    if (note) {
      updateNote(note.id, data);
    } else {
      addNote(data);
    }
  }, [note, updateNote, addNote, buildData]);

  /** Debounced save fired while typing. */
  const scheduleSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (editorRef.current) save();
    }, 600);
  }, [save]);

  // Initialize the editor with the note's rendered markdown when opened.
  useEffect(() => {
    if (open) {
      setTitle(note?.title ?? '');
      setColor(note?.color ?? 'default');
      setPinned(note?.pinned ?? false);
      setProjectId(note?.projectId);
      setTaskId(note?.taskId);
      if (editorRef.current) {
        editorRef.current.innerHTML = note?.contentMd ? renderMarkdown(note.contentMd) : '';
        setHasContent(!!editorRef.current.innerText.trim());
      }
      if (focusContent && editorRef.current) {
        setTimeout(() => editorRef.current?.focus(), 50);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, note?.id]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  // Flush pending save on close.
  useEffect(() => {
    if (!open && saveTimer.current) {
      clearTimeout(saveTimer.current);
      if (editorRef.current) save();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  /** Apply a document command to the selection and sync the stored markdown. */
  const exec = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (editorRef.current) save();
    }, 150);
  };

  const insertLink = () => {
    // Insert a real anchor so it renders as a clickable link immediately.
    // On save, turndown converts it back to `[text](url)` markdown.
    editorRef.current?.focus();
    document.execCommand('insertHTML', false, '<a href="https://...">https...</a>');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (editorRef.current) save();
    }, 200);
  };

  const isNew = !note;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      // Stop clicks from bubbling to the note card (which would reopen the modal).
      onClick={(e) => e.stopPropagation()}
    >
      {/* Backdrop — click closes */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />

      {/* Panel — tinted with the note color so the choice is visible while viewing */}
      <div
        className={`relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border text-magy-text font-body p-4 shadow-xl ${NOTE_COLOR_CLASSES[color]}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => onOpenChange(false)}
          aria-label={t('tasks.close')}
          className="absolute top-2 right-2 z-10 text-magy-muted hover:text-magy-text"
        >
          <XIcon className="size-4" />
        </Button>

        {/* Title */}
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('notes.titlePlaceholder')}
          className="border-none bg-transparent text-xl font-heading text-magy-lime-text placeholder:text-magy-muted px-1 py-0 h-auto shadow-none focus-visible:ring-0 w-[calc(100%-3rem)]"
        />

        {/* Formatting toolbar */}
        <div className="flex items-center gap-1 flex-wrap border-b border-magy-border pb-2 mt-1">
          <ToolbarButton label={t('notes.tb.bold')} onClick={() => exec('bold')}>
            <BoldIcon className="size-4" />
          </ToolbarButton>
          <ToolbarButton label={t('notes.tb.italic')} onClick={() => exec('italic')}>
            <ItalicIcon className="size-4" />
          </ToolbarButton>
          <ToolbarButton label={t('notes.tb.h1')} onClick={() => exec('formatBlock', 'h1')}>
            <Heading1Icon className="size-4" />
          </ToolbarButton>
          <ToolbarButton label={t('notes.tb.h2')} onClick={() => exec('formatBlock', 'h2')}>
            <Heading2Icon className="size-4" />
          </ToolbarButton>
          <ToolbarButton label={t('notes.tb.list')} onClick={() => exec('insertUnorderedList')}>
            <ListIcon className="size-4" />
          </ToolbarButton>
          <ToolbarButton label={t('notes.tb.orderedList')} onClick={() => exec('insertOrderedList')}>
            <ListOrderedIcon className="size-4" />
          </ToolbarButton>
          <ToolbarButton label={t('notes.tb.code')} onClick={() => exec('formatBlock', 'pre')}>
            <CodeIcon className="size-4" />
          </ToolbarButton>
          <ToolbarButton label={t('notes.tb.quote')} onClick={() => exec('formatBlock', 'blockquote')}>
            <QuoteIcon className="size-4" />
          </ToolbarButton>
          <ToolbarButton label={t('notes.tb.link')} onClick={insertLink}>
            <LinkIcon className="size-4" />
          </ToolbarButton>
        </div>

        {/* Live-editable content (Google Keep style: click and type directly) */}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => {
            setHasContent(!!(e.currentTarget as HTMLDivElement).innerText.trim());
            scheduleSave();
          }}
          className="min-h-[220px] outline-none text-sm leading-relaxed break-words [overflow-wrap:anywhere] mt-2 [&_a]:text-magy-lime-text [&_a]:break-all [&_code]:bg-magy-surface-2 [&_code]:px-1 [&_code]:rounded [&_code]:break-all [&_pre]:bg-magy-surface-2 [&_pre]:p-3 [&_pre]:rounded-md [&_pre]:overflow-x-auto [&_li]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-magy-violet-primary/40 [&_blockquote]:pl-3 [&_blockquote]:text-magy-muted [&_h1]:text-xl [&_h1]:font-heading [&_h2]:text-lg [&_h2]:font-heading [&_h3]:text-base [&_h3]:font-heading [&_table]:w-full [&_td]:border [&_td]:border-magy-border [&_td]:p-1.5 [&_th]:border [&_th]:border-magy-border [&_th]:p-1.5 empty:before:content-[attr(data-placeholder)] empty:before:text-magy-muted"
          data-placeholder={t('notes.contentPlaceholder')}
        />

        {(project || task) && (
          <div className="flex flex-wrap gap-1 mt-3">
            {project && (
              <span className="text-[11px] text-magy-muted bg-magy-surface-2 px-2 py-0.5 rounded-full">
                {project.emoji} {project.name}
              </span>
            )}
            {task && (
              <span className="text-[11px] text-magy-muted bg-magy-surface-2 px-2 py-0.5 rounded-full truncate max-w-[200px]">
                ☑ {task.title}
              </span>
            )}
          </div>
        )}

        {/* Footer controls */}
        <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-magy-border">
          <div className="flex items-center gap-1.5">
            {NOTE_COLOR_SWATCHES.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setColor(option.value);
                  save();
                }}
                aria-label={option.value}
                className={`w-5 h-5 rounded-full cursor-pointer border border-white/20 ${
                  color === option.value ? 'ring-2 ring-magy-lime-primary scale-110' : ''
                } ${option.className}`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                setPinned(!pinned);
                save();
              }}
              aria-label={pinned ? t('notes.unpin') : t('notes.pin')}
              className={
                pinned
                  ? 'text-magy-lime-primary! hover:text-magy-lime-secondary!'
                  : 'text-magy-muted hover:text-magy-lime-text'
              }
            >
              <PinIcon className="size-4" />
            </Button>
            <Button
              size="sm"
              onClick={() => {
                submit();
                onOpenChange(false);
              }}
              disabled={title.trim() === '' && !hasContent}
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
            >
              <CheckIcon className="size-4" />
              {isNew ? t('notes.add') : t('notes.done')}
            </Button>
          </div>
        </div>

        {/* Project / task linking */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('create.projectLabel')}</label>
            <select
              value={projectId ?? ''}
              onChange={(e) => {
                setProjectId(e.target.value === '' ? undefined : e.target.value);
                save();
              }}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
            >
              <option value="">{t('create.noProject')}</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.emoji} {project.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('notes.taskLabel')}</label>
            <select
              value={taskId ?? ''}
              onChange={(e) => {
                setTaskId(e.target.value === '' ? undefined : e.target.value);
                save();
              }}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
            >
              <option value="">{t('notes.noTask')}</option>
              {tasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title.slice(0, 40)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};

/** Small icon button for the formatting toolbar. */
const ToolbarButton: React.FC<{
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, onClick, children }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    onMouseDown={(e) => e.preventDefault()}
    className="p-1.5 rounded-md cursor-pointer text-magy-muted hover:text-magy-lime-text hover:bg-magy-surface-2"
  >
    {children}
  </button>
);
