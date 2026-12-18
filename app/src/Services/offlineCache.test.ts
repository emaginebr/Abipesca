import { describe, expect, it } from 'vitest';
import type { ArticleInfo, ArticleSummaryInfo, NewsPagedResult } from '../types/news';
import { ARTICLE_PREFIX, MAX_CACHED_ARTICLES, USER_KEY, offlineCache } from './offlineCache';

const article = (slug: string): ArticleInfo => ({
  articleId: slug.length,
  slug,
  title: `Title ${slug}`,
  summary: null,
  coverImageUrl: null,
  status: 4,
  publishedAt: '2026-12-01T10:00:00Z',
  category: { categoryId: 1, slug: 'mercado', title: 'Mercado' },
  tags: [],
  author: { userId: 1, name: 'Autor' },
  content: '<p>Texto</p>',
  contentType: 1,
  roles: [],
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  coverImageKey: null,
});

const page = (slugs: string[]): NewsPagedResult<ArticleSummaryInfo> => ({
  items: slugs.map((s) => article(s)),
  page: 1,
  pageSize: 10,
  total: slugs.length,
  totalCount: slugs.length,
  totalPages: 1,
});

const articleKeys = (): string[] =>
  Object.keys(localStorage).filter((key) => key.startsWith(ARTICLE_PREFIX));

describe('offlineCache', () => {
  it('stores the first feed page per category (null = all)', () => {
    offlineCache.saveFeed(null, page(['a']));
    offlineCache.saveFeed('mercado', page(['b', 'c']));

    expect(localStorage.getItem('conecta_feed_all')).not.toBeNull();
    expect(localStorage.getItem('conecta_feed_mercado')).not.toBeNull();
    expect(offlineCache.getFeed(null)?.data.items.map((i) => i.slug)).toEqual(['a']);
    expect(offlineCache.getFeed('mercado')?.data.items.map((i) => i.slug)).toEqual(['b', 'c']);
    expect(offlineCache.getFeed('mercado')?.savedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(offlineCache.getFeed('outra')).toBeNull();
  });

  it(`keeps at most ${MAX_CACHED_ARTICLES} articles, dropping the least recently used`, () => {
    for (let i = 1; i <= MAX_CACHED_ARTICLES + 5; i += 1) offlineCache.saveArticle(article(`n${i}`));

    expect(articleKeys()).toHaveLength(MAX_CACHED_ARTICLES);
    // The 5 oldest are gone, the newest stays
    for (let i = 1; i <= 5; i += 1) expect(offlineCache.getArticle(`n${i}`)).toBeNull();
    expect(offlineCache.getArticle(`n${MAX_CACHED_ARTICLES + 5}`)?.data.title).toBe(`Title n${MAX_CACHED_ARTICLES + 5}`);
  });

  it('reading an article refreshes it in the LRU', () => {
    for (let i = 1; i <= MAX_CACHED_ARTICLES; i += 1) offlineCache.saveArticle(article(`n${i}`));
    // n1 is the oldest: reading it moves it to the front
    expect(offlineCache.getArticle('n1')).not.toBeNull();
    offlineCache.saveArticle(article('novo'));

    expect(offlineCache.getArticle('n1')).not.toBeNull();
    expect(offlineCache.getArticle('n2')).toBeNull();
    expect(offlineCache.cachedArticleSlugs()[0]).toBe('n1');
  });

  it('saving the same slug again does not duplicate it', () => {
    offlineCache.saveArticle(article('mesma'));
    offlineCache.saveArticle(article('mesma'));
    expect(articleKeys()).toEqual([`${ARTICLE_PREFIX}mesma`]);
  });

  it('clear() (logout) removes feeds, articles and the cached profile but keeps other keys', () => {
    offlineCache.saveFeed(null, page(['a']));
    offlineCache.saveFeed('mercado', page(['b']));
    offlineCache.saveArticle(article('x'));
    offlineCache.saveUser({ userId: 1, name: 'Maria', email: 'maria@x.com' });
    localStorage.setItem('conecta_lang', 'en');
    localStorage.setItem('abipesca_token', 'tkn');

    offlineCache.clear();

    expect(Object.keys(localStorage).filter((k) => k.startsWith('conecta_feed_') || k.startsWith(ARTICLE_PREFIX))).toEqual([]);
    expect(localStorage.getItem(USER_KEY)).toBeNull();
    expect(localStorage.getItem('conecta_lang')).toBe('en');
    expect(localStorage.getItem('abipesca_token')).toBe('tkn');
  });

  it('ignores corrupted entries', () => {
    localStorage.setItem(`${ARTICLE_PREFIX}ruim`, '{not json');
    expect(offlineCache.getArticle('ruim')).toBeNull();
  });
});
