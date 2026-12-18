import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_BASE, ApiError } from './authService';
import type { ArticleInfo, ArticleSummaryInfo, NewsPagedResult } from '../types/news';
import { NewsService } from './newsService';
import { offlineCache } from './offlineCache';

const summary = (slug: string): ArticleSummaryInfo => ({
  articleId: slug.length,
  slug,
  title: slug,
  summary: null,
  coverImageUrl: null,
  status: 4,
  publishedAt: null,
  category: { categoryId: 1, slug: 'mercado', title: 'Mercado' },
  tags: [],
  author: { userId: 1, name: 'Autor' },
});

const paged = (slugs: string[], totalCount = slugs.length): NewsPagedResult<ArticleSummaryInfo> => ({
  items: slugs.map(summary),
  page: 1,
  pageSize: 10,
  total: totalCount,
  totalCount,
  totalPages: Math.ceil(totalCount / 10),
});

const fullArticle = (slug: string): ArticleInfo => ({
  ...summary(slug),
  content: '<p>Oi</p>',
  contentType: 1,
  roles: [],
  createdAt: '',
  updatedAt: '',
  coverImageKey: null,
});

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('newsService', () => {
  const fetchMock = vi.fn<typeof fetch>();
  let service: NewsService;

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
    service = new NewsService();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const lastCall = (): { url: string; init: RequestInit | undefined } => {
    const call = fetchMock.mock.calls.at(-1);
    return { url: String(call?.[0]), init: call?.[1] };
  };

  it('calls GET /news with the filters and the Bearer token', async () => {
    localStorage.setItem('abipesca_token', 'abc123');
    fetchMock.mockResolvedValueOnce(json(paged(['a'])));

    const result = await service.search({ category: 'mercado', tag: 'tilapia', q: 'export', page: 2, pageSize: 5 });

    const { url, init } = lastCall();
    expect(url).toBe(`${API_BASE}/news?category=mercado&tag=tilapia&q=export&page=2&pageSize=5`);
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer abc123');
    expect(init?.method ?? 'GET').toBe('GET');
    expect(result.items[0]?.slug).toBe('a');
  });

  it('sends no Authorization header without a session', async () => {
    fetchMock.mockResolvedValueOnce(json(paged([])));
    await service.search();
    expect(new Headers(lastCall().init?.headers).has('Authorization')).toBe(false);
  });

  it('reads the total of news from totalCount', async () => {
    fetchMock.mockResolvedValueOnce(json(paged(['a'], 37)));
    await expect(service.getTotalCount()).resolves.toBe(37);
    expect(lastCall().url).toContain('pageSize=1');
  });

  it('uses the public routes for article, category tree and popular tags', async () => {
    fetchMock
      .mockResolvedValueOnce(json(fullArticle('pl-4789')))
      .mockResolvedValueOnce(json([]))
      .mockResolvedValueOnce(json([]));

    await service.getBySlug('pl-4789');
    expect(lastCall().url).toBe(`${API_BASE}/news/pl-4789`);
    await service.getCategoryTree();
    expect(lastCall().url).toBe(`${API_BASE}/news/categories/tree`);
    await service.getPopularTags(8);
    expect(lastCall().url).toBe(`${API_BASE}/news/tags/popular?take=8`);
  });

  it('turns API errors into ApiError with the server message', async () => {
    fetchMock.mockResolvedValueOnce(json({ sucesso: false, mensagem: 'Não encontrada', erros: null }, 404));
    const error = await service.getBySlug('x').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
    expect((error as ApiError).message).toBe('Não encontrada');
  });

  it('calls onUnauthorized on 401', async () => {
    const onUnauthorized = vi.fn();
    service.setOnUnauthorized(onUnauthorized);
    fetchMock.mockResolvedValueOnce(new Response('', { status: 401 }));
    await expect(service.search()).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('caches the first feed page and serves it when the network fails', async () => {
    fetchMock.mockResolvedValueOnce(json(paged(['a', 'b'])));
    const online = await service.getFeed('mercado');
    expect(online.fromCache).toBe(false);

    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const offline = await service.getFeed('mercado');
    expect(offline.fromCache).toBe(true);
    expect(offline.savedAt).not.toBeNull();
    expect(offline.data.items.map((i) => i.slug)).toEqual(['a', 'b']);
  });

  it('does not cache pages after the first', async () => {
    fetchMock.mockResolvedValueOnce(json({ ...paged(['z']), page: 2 }));
    await service.getFeed(null, 2);
    expect(offlineCache.getFeed(null)).toBeNull();
  });

  it('rethrows network errors when there is no cache, and HTTP errors even with cache', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(service.getFeed('vazia')).rejects.toBeInstanceOf(TypeError);

    offlineCache.saveFeed('mercado', paged(['a']));
    fetchMock.mockResolvedValueOnce(json({ sucesso: false, mensagem: 'Erro', erros: null }, 500));
    await expect(service.getFeed('mercado')).rejects.toBeInstanceOf(ApiError);
  });

  it('caches opened articles and serves them offline', async () => {
    fetchMock.mockResolvedValueOnce(json(fullArticle('lida')));
    await service.getArticle('lida');

    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const cached = await service.getArticle('lida');
    expect(cached.fromCache).toBe(true);
    expect(cached.data.slug).toBe('lida');

    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(service.getArticle('nunca-aberta')).rejects.toBeInstanceOf(TypeError);
  });
});
