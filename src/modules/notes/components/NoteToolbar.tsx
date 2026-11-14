import { useT } from '@/i18n/useI18nStore';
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
  StrikethroughIcon,
  ListChecksIcon,
} from 'lucide-react';
import type { NoteToolbarProps } from '../types';

// #region Internal helpers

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
    onMouseDown={(event) => event.preventDefault()}
    className="p-1.5 rounded-md cursor-pointer text-magy-note-muted hover:text-magy-note-text hover:bg-magy-note-hover"
  >
    {children}
  </button>
);

// #endregion

// #region Component

export const NoteToolbar: React.FC<NoteToolbarProps> = ({ onWrap, onPrefix, onLink }) => {
  const t = useT();

  return (
    <div className="flex items-center gap-1 overflow-x-auto sm:flex-wrap border-b border-magy-note-border-strong pb-2 mt-1 shrink-0">
      <ToolbarButton label={t('notes.tb.bold')} onClick={() => onWrap('**')}>
        <BoldIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={t('notes.tb.italic')} onClick={() => onWrap('*')}>
        <ItalicIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={t('notes.tb.strike')} onClick={() => onWrap('~~')}>
        <StrikethroughIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={t('notes.tb.h1')} onClick={() => onPrefix('# ')}>
        <Heading1Icon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={t('notes.tb.h2')} onClick={() => onPrefix('## ')}>
        <Heading2Icon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={t('notes.tb.list')} onClick={() => onPrefix('- ')}>
        <ListIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={t('notes.tb.orderedList')} onClick={() => onPrefix('1. ')}>
        <ListOrderedIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={t('notes.tb.checkbox')} onClick={() => onPrefix('- [ ] ')}>
        <ListChecksIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={t('notes.tb.code')} onClick={() => onWrap('`', 'code')}>
        <CodeIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={t('notes.tb.quote')} onClick={() => onPrefix('> ')}>
        <QuoteIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={t('notes.tb.link')} onClick={onLink}>
        <LinkIcon className="size-4" />
      </ToolbarButton>
    </div>
  );
};

// #endregion
