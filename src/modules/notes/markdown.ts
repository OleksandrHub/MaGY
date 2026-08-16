import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({ gfm: true, breaks: true });

/**
 * Renders a Markdown string to sanitized HTML for preview.
 * GFM adds task lists, tables and strikethrough; DOMPurify strips any
 * dangerous markup so note content can never inject scripts.
 */
export const renderMarkdown = (source: string): string =>
  DOMPurify.sanitize(marked.parse(source, { async: false }) as string);
