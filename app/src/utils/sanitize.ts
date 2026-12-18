import DOMPurify from 'dompurify';

/**
 * Sanitizes article HTML before rendering: no scripts, event handlers, iframes, forms or styles.
 * Links open in a new tab with rel="noopener noreferrer".
 */
export const sanitizeArticleHtml = (html: string): string => {
  const clean = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select'],
    FORBID_ATTR: ['style', 'srcset'],
    ALLOW_DATA_ATTR: false,
    RETURN_TRUSTED_TYPE: false,
  });
  if (typeof document === 'undefined') return clean;
  const template = document.createElement('template');
  template.innerHTML = clean;
  template.content.querySelectorAll('a[href]').forEach((anchor) => {
    anchor.setAttribute('target', '_blank');
    anchor.setAttribute('rel', 'noopener noreferrer');
  });
  template.content.querySelectorAll('img').forEach((img) => {
    img.setAttribute('loading', 'lazy');
    if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
  });
  return template.innerHTML;
};

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Minimal Markdown → HTML (paragraphs, headings, lists, bold/italic, links) for articles stored as
 * Markdown. The output still goes through sanitizeArticleHtml.
 */
export const markdownToHtml = (markdown: string): string => {
  const inline = (text: string): string =>
    escapeHtml(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')
      // Any other link target (javascript:, data:, relative...) is dropped: only the label is kept
      .replace(/\[([^\]]+)\]\((?:[^()\s]|\([^()\s]*\))+\)/g, '$1');

  return markdown
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const heading = /^(#{1,4})\s+(.+)$/.exec(block);
      if (heading) {
        const level = Math.min(Math.max((heading[1] ?? '#').length + 1, 2), 4);
        return `<h${level}>${inline(heading[2] ?? '')}</h${level}>`;
      }
      const lines = block.split('\n');
      if (lines.every((line) => /^[-*]\s+/.test(line))) {
        return `<ul>${lines.map((line) => `<li>${inline(line.replace(/^[-*]\s+/, ''))}</li>`).join('')}</ul>`;
      }
      if (lines.every((line) => /^\d+\.\s+/.test(line))) {
        return `<ol>${lines.map((line) => `<li>${inline(line.replace(/^\d+\.\s+/, ''))}</li>`).join('')}</ol>`;
      }
      if (block.startsWith('>')) {
        return `<blockquote>${inline(block.replace(/^>\s?/gm, ''))}</blockquote>`;
      }
      return `<p>${lines.map(inline).join('<br>')}</p>`;
    })
    .join('');
};
