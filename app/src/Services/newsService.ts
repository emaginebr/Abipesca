import { API_BASE, ApiError, TOKEN_STORAGE_KEY } from './authService';
import type { ApiErrorBody } from '../types/auth';
import type {
  ArticleInfo,
  ArticleSummaryInfo,
  CachedValue,
  CategoryInfo,
  NewsPagedResult,
  NewsQuery,
  TagInfo,
} from '../types/news';
import { offlineCache } from './offlineCache';

export const DEFAULT_PAGE_SIZE = 10;

interface NewsServiceConfig {
  /** Called on 401 (session expired) */
  onUnauthorized?: () => void;
}

/** True when fetch failed without a server response (offline, DNS, CORS, aborted) */
export const isNetworkError = (err: unknown): boolean => err instanceof TypeError && !(err instanceof ApiError);

const isErrorBody = (value: unknown): value is ApiErrorBody =>
  typeof value === 'object' && value !== null && ('mensagem' in value || 'erros' in value);

/**
 * News Service — public news of the Abipesca API (GET /news, /news/{slug}, /news/categories/tree,
 * /news/tags/popular) with fetch, sending the Bearer token so restricted articles follow the
 * user's roles. API calls never go through the service worker (not precached nor runtime-cached).
 */
export class NewsService {
  private config: NewsServiceConfig;

  constructor(config: NewsServiceConfig = {}) {
    this.config = config;
  }

  /** Register the callback invoked on 401 */
  setOnUnauthorized(callback: (() => void) | undefined): void {
    this.config.onUnauthorized = callback;
  }

  private getHeaders(): HeadersInit {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (response.status === 401) this.config.onUnauthorized?.();
    if (!response.ok) {
      let message = '';
      let erros: string[] = [];
      const text = await response.text();
      if (text) {
        try {
          const parsed: unknown = JSON.parse(text);
          if (isErrorBody(parsed)) {
            erros = parsed.erros ?? [];
            message = parsed.mensagem || erros.join(' ');
          }
        } catch {
          message = '';
        }
      }
      throw new ApiError(message || `HTTP ${response.status}`, response.status, erros);
    }
    return (await response.json()) as T;
  }

  private async get<T>(path: string): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, { method: 'GET', headers: this.getHeaders() });
    return this.handleResponse<T>(response);
  }

  /** GET /news — visible articles, newest first */
  async search(query: NewsQuery = {}): Promise<NewsPagedResult<ArticleSummaryInfo>> {
    const params = new URLSearchParams();
    if (query.category) params.set('category', query.category);
    if (query.tag) params.set('tag', query.tag);
    if (query.q) params.set('q', query.q);
    params.set('page', String(query.page ?? 1));
    params.set('pageSize', String(query.pageSize ?? DEFAULT_PAGE_SIZE));
    return this.get<NewsPagedResult<ArticleSummaryInfo>>(`/news?${params.toString()}`);
  }

  /** GET /news/{slug} — one visible article (404 when missing or not visible) */
  async getBySlug(slug: string): Promise<ArticleInfo> {
    return this.get<ArticleInfo>(`/news/${encodeURIComponent(slug)}`);
  }

  /** GET /news/categories/tree — categories with visible articles (flat, with parentId) */
  async getCategoryTree(): Promise<CategoryInfo[]> {
    return this.get<CategoryInfo[]>('/news/categories/tree');
  }

  /** GET /news/tags/popular — most used tags */
  async getPopularTags(take = 12): Promise<TagInfo[]> {
    return this.get<TagInfo[]>(`/news/tags/popular?take=${take}`);
  }

  /** Total of visible articles (totalCount of GET /news with pageSize=1) */
  async getTotalCount(): Promise<number> {
    const result = await this.search({ page: 1, pageSize: 1 });
    return result.totalCount ?? result.total ?? 0;
  }

  /**
   * Feed page of a category. The first page is cached; when the network fails on the first page
   * the cached copy is returned with `fromCache: true`.
   */
  async getFeed(category: string | null, page = 1): Promise<CachedValue<NewsPagedResult<ArticleSummaryInfo>>> {
    try {
      const data = await this.search({ category: category ?? undefined, page, pageSize: DEFAULT_PAGE_SIZE });
      if (page === 1) offlineCache.saveFeed(category, data);
      return { data, fromCache: false, savedAt: null };
    } catch (err) {
      if (page === 1 && isNetworkError(err)) {
        const cached = offlineCache.getFeed(category);
        if (cached) return { data: cached.data, fromCache: true, savedAt: cached.savedAt };
      }
      throw err;
    }
  }

  /** Article by slug, cached (LRU) when read online; cached copy when the network fails */
  async getArticle(slug: string): Promise<CachedValue<ArticleInfo>> {
    try {
      const data = await this.getBySlug(slug);
      offlineCache.saveArticle(data);
      return { data, fromCache: false, savedAt: null };
    } catch (err) {
      if (isNetworkError(err)) {
        const cached = offlineCache.getArticle(slug);
        if (cached) return { data: cached.data, fromCache: true, savedAt: cached.savedAt };
      }
      throw err;
    }
  }
}

export const newsService = new NewsService();
export default NewsService;
