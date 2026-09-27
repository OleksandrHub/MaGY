import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({ gfm: true, breaks: true });

// #region Constants

// Allow-list, not a block-list: only what Markdown can legitimately produce.
// Do not widen it without reading docs/dev/notes-editing.md.
DOMPurify.setConfig({
  ALLOWED_TAGS: [
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'p',
    'br',
    'hr',
    'blockquote',
    'ol',
    'ul',
    'li',
    'pre',
    'code',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'a',
    'em',
    'strong',
    's',
    'del',
    'input',
  ],
  ALLOWED_ATTR: ['href', 'title', 'checked', 'type', 'disabled', 'align'],
});

// #endregion

// #region Public API

export const renderMarkdown = (source: string): string =>
  DOMPurify.sanitize(marked.parse(source, { async: false }) as string);

// #endregion
