import { describe, expect, it } from 'vitest';
import { markdownToHtml, sanitizeArticleHtml } from './sanitize';

describe('sanitizeArticleHtml', () => {
  it('removes scripts, event handlers and javascript: URLs', () => {
    const html = sanitizeArticleHtml(
      '<p onclick="steal()">Oi<script>alert(1)</script></p><img src="x.png" onerror="steal()"><a href="javascript:steal()">link</a>',
    );
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/onclick|onerror/i);
    expect(html).not.toMatch(/javascript:/i);
    expect(html).toContain('<p>Oi</p>');
  });

  it('removes iframes, forms and inline styles', () => {
    const html = sanitizeArticleHtml(
      '<iframe src="https://evil.example"></iframe><form><input name="x"></form><p style="position:fixed">t</p>',
    );
    expect(html).not.toMatch(/<iframe|<form|<input|style=/i);
    expect(html).toContain('<p>t</p>');
  });

  it('keeps formatting and opens links in a new tab safely', () => {
    const html = sanitizeArticleHtml('<h2>Título</h2><p><strong>forte</strong> <a href="https://abipesca.com.br">site</a></p>');
    expect(html).toContain('<h2>Título</h2>');
    expect(html).toContain('<strong>forte</strong>');
    expect(html).toMatch(/<a [^>]*href="https:\/\/abipesca\.com\.br"/);
    expect(html).toMatch(/target="_blank"/);
    expect(html).toMatch(/rel="noopener noreferrer"/);
  });

  it('lazy-loads images', () => {
    expect(sanitizeArticleHtml('<img src="/a.png" alt="peixe">')).toMatch(/loading="lazy"/);
  });
});

describe('markdownToHtml', () => {
  it('escapes raw HTML so markdown content cannot inject markup', () => {
    const html = sanitizeArticleHtml(markdownToHtml('# Título\n\n<script>alert(1)</script> **forte**'));
    // Markdown headings are demoted one level (h1 -> h2): the page title is the only <h1>
    expect(html).toContain('<h2>Título</h2>');
    expect(html).toContain('<strong>forte</strong>');
    expect(html).not.toMatch(/<script/i);
  });

  it('renders lists and safe links only', () => {
    const html = sanitizeArticleHtml(markdownToHtml('- um\n- dois\n\n[ok](https://x.com) [mau](javascript:alert(1))'));
    expect(html).toContain('<ul><li>um</li><li>dois</li></ul>');
    expect(html).toMatch(/href="https:\/\/x\.com"/);
    expect(html).not.toMatch(/javascript:/i);
  });
});
