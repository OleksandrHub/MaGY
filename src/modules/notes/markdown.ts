import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({ gfm: true, breaks: true });

/**
 * Only the tags/attributes that Markdown can legitimately produce are allowed.
 * Anything else (`<script>`, `<iframe>`, `<object>`, event handlers like
 * `onerror`, `javascript:` URLs, raw `<img>`/`<svg>`) is stripped by DOMPurify
 * before the HTML ever reaches `dangerouslySetInnerHTML`. Note content can
 * therefore never inject or execute code.
 */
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

/**
 * Renders a Markdown string to sanitized HTML for preview.
 * GFM adds task lists, tables and strikethrough; DOMPurify strips any
 * dangerous markup so note content can never inject scripts.
 */
export const renderMarkdown = (source: string): string =>
  DOMPurify.sanitize(marked.parse(source, { async: false }) as string);
