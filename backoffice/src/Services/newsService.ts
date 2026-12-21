import type {
  AiArticleResult,
  AiReviewResult,
  AiStatusInfo,
  ArticleAction,
  ArticleInfo,
  ArticleInsertInfo,
  ArticlePublishInfo,
  ArticleSearchParams,
  ArticleSummaryInfo,
  CategoryInfo,
  CategoryInsertInfo,
  NewsImageResult,
  NewsImageUsage,
  PagedResult,
  RoleInfo,
  TagInfo,
  TagInsertInfo,
  TagSearchParams,
} from '../types/news';
import type { ApiErrorBody } from '../types/auth';
import { ApiError, TOKEN_STORAGE_KEY } from './authService';

const API_BASE = (import.meta.env.VITE_API_URL || '/api/abipesca').replace(/\/+$/, '');

/** Form fields of the article editor that can receive server errors. */
export type ArticleField = 'title' | 'slug' | 'summary' | 'content' | 'categoryId' | 'coverImageKey' | 'tags' | 'roles';

/** Server errors grouped by form field (messages that match no field stay in `general`). */
export type FieldErrors = Partial<Record<ArticleField | 'general', string[]>>;

/**
 * The backend returns `{sucesso, mensagem, erros}` with plain messages (no field names).
 * Messages are matched to fields by the keyword they start with / contain.
 */
const FIELD_PATTERNS: Array<[ArticleField, RegExp]> = [
  ['title', /t[ií]tulo/i],
  ['slug', /\bslug\b/i],
  ['summary', /resumo/i],
  ['coverImageKey', /capa/i],
  ['content', /conte[uú]do/i],
  ['categoryId', /categoria/i],
  ['tags', /\btags?\b/i],
  ['roles', /pap[eé]is|papel/i],
];

/** Error thrown by NewsService: ApiError (status + message) plus errors grouped by field. */
export class NewsApiError extends ApiError {
  fieldErrors: FieldErrors;

  constructor(message: string, status: number, erros: string[] = []) {
    super(message, status, erros);
    this.name = 'NewsApiError';
    this.fieldErrors = NewsApiError.groupByField(erros.length > 0 ? erros : message ? [message] : []);
  }

  /** Groups server messages by the form field they refer to. */
  static groupByField(messages: string[]): FieldErrors {
    const result: FieldErrors = {};
    for (const msg of messages) {
      const match = FIELD_PATTERNS.find(([, re]) => re.test(msg));
      const key: ArticleField | 'general' = match ? match[0] : 'general';
      (result[key] ??= []).push(msg);
    }
    return result;
  }
}

interface NewsServiceConfig {
  onUnauthorized?: () => void;
}

const isErrorBody = (value: unknown): value is ApiErrorBody =>
  typeof value === 'object' && value !== null && ('mensagem' in value || 'erros' in value);

/** News Service — all calls to the news module of the Abipesca API (admin routes) using fetch. */
class NewsService {
  private config: NewsServiceConfig;

  constructor(config: NewsServiceConfig = {}) {
    this.config = config;
  }

  /** Registers the callback run on HTTP 401 (session expired). */
  setOnUnauthorized(callback: (() => void) | undefined): void {
    this.config.onUnauthorized = callback;
  }

  private getHeaders(auth: boolean, json = true): HeadersInit {
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (response.status === 401) {
      this.config.onUnauthorized?.();
    }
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
          } else if (typeof parsed === 'string') {
            message = parsed;
          }
        } catch {
          message = text;
        }
      }
      throw new NewsApiError(message || `HTTP ${response.status}`, response.status, erros);
    }
    if (response.status === 204) return undefined as T;
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  private async request<T>(path: string, method: string, body?: unknown): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: this.getHeaders(true),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return this.handleResponse<T>(response);
  }

  private static toQuery(params: Record<string, string | number | null | undefined>): string {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') query.set(key, String(value));
    });
    const qs = query.toString();
    return qs ? `?${qs}` : '';
  }

  // --- Articles ---

  /** Paged article search (status, category incl. descendants, tag slug, author, text). */
  searchArticles(params: ArticleSearchParams = {}): Promise<PagedResult<ArticleSummaryInfo>> {
    const qs = NewsService.toQuery({
      status: params.status,
      categoryId: params.categoryId,
      tag: params.tag,
      authorId: params.authorId,
      q: params.q?.trim(),
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 10,
    });
    return this.request<PagedResult<ArticleSummaryInfo>>(`/news/articles${qs}`, 'GET');
  }

  /** Gets an article by id (any status). */
  getArticle(articleId: number): Promise<ArticleInfo> {
    return this.request<ArticleInfo>(`/news/articles/${articleId}`, 'GET');
  }

  /** Creates a Draft. */
  createArticle(data: ArticleInsertInfo): Promise<ArticleInfo> {
    return this.request<ArticleInfo>('/news/articles', 'POST', data);
  }

  /** Updates the article content (status changes only through actions). */
  updateArticle(articleId: number, data: ArticleInsertInfo): Promise<ArticleInfo> {
    return this.request<ArticleInfo>(`/news/articles/${articleId}`, 'PUT', data);
  }

  /** Publishes now (publishedAt null) or schedules (future publishedAt). */
  publishArticle(articleId: number, data: ArticlePublishInfo = { publishedAt: null }): Promise<ArticleInfo> {
    return this.request<ArticleInfo>(`/news/articles/${articleId}/publish`, 'POST', data);
  }

  /** Runs a transition action (unpublish, archive, restore, submit, reject — publish uses publishArticle). */
  transitionArticle(articleId: number, action: Exclude<ArticleAction, 'publish'>): Promise<ArticleInfo> {
    return this.request<ArticleInfo>(`/news/articles/${articleId}/${action}`, 'POST');
  }

  /** Deletes a Draft/Review article (409 otherwise). */
  deleteArticle(articleId: number): Promise<void> {
    return this.request<void>(`/news/articles/${articleId}`, 'DELETE');
  }

  // --- Categories ---

  /** Every category as a flat list (parentId) with article counts. */
  listCategories(): Promise<CategoryInfo[]> {
    return this.request<CategoryInfo[]>('/news/categories', 'GET');
  }

  /** Creates a category. */
  createCategory(data: CategoryInsertInfo): Promise<CategoryInfo> {
    return this.request<CategoryInfo>('/news/categories', 'POST', data);
  }

  /** Renames / moves a category. */
  updateCategory(categoryId: number, data: CategoryInsertInfo): Promise<CategoryInfo> {
    return this.request<CategoryInfo>(`/news/categories/${categoryId}`, 'PUT', data);
  }

  /** Deletes a category (409 with message when it has children or articles). */
  deleteCategory(categoryId: number): Promise<void> {
    return this.request<void>(`/news/categories/${categoryId}`, 'DELETE');
  }

  // --- Tags ---

  /** Paged tag search with article counts. */
  searchTags(params: TagSearchParams = {}): Promise<PagedResult<TagInfo>> {
    const qs = NewsService.toQuery({ q: params.q?.trim(), page: params.page ?? 1, pageSize: params.pageSize ?? 10 });
    return this.request<PagedResult<TagInfo>>(`/news/tags${qs}`, 'GET');
  }

  /** Creates a tag. */
  createTag(data: TagInsertInfo): Promise<TagInfo> {
    return this.request<TagInfo>('/news/tags', 'POST', data);
  }

  /** Renames a tag. */
  updateTag(tagId: number, data: TagInsertInfo): Promise<TagInfo> {
    return this.request<TagInfo>(`/news/tags/${tagId}`, 'PUT', data);
  }

  /** Deletes a tag (removed from its articles). */
  deleteTag(tagId: number): Promise<void> {
    return this.request<void>(`/news/tags/${tagId}`, 'DELETE');
  }

  /** Moves the articles of `tagId` to `targetId` and removes `tagId`. */
  mergeTag(tagId: number, targetId: number): Promise<TagInfo> {
    return this.request<TagInfo>(`/news/tags/${tagId}/merge/${targetId}`, 'POST');
  }

  // --- Images ---

  /** Uploads an image (multipart field "file"). 503 when storage is not configured. */
  async uploadImage(file: File, usage: NewsImageUsage): Promise<NewsImageResult> {
    const form = new FormData();
    form.append('file', file);
    const response = await fetch(`${API_BASE}/news/images?usage=${usage}`, {
      method: 'POST',
      headers: this.getHeaders(true, false),
      body: form,
    });
    return this.handleResponse<NewsImageResult>(response);
  }

  // --- AI (503 when not configured, 429 daily quota, 502 provider failure) ---

  /** What is enabled and the remaining daily generations. */
  getAiStatus(): Promise<AiStatusInfo> {
    return this.request<AiStatusInfo>('/ai/status', 'GET');
  }

  /** Generates a Draft article from a prompt (optionally with a generated cover). */
  generateArticle(prompt: string, withCover: boolean): Promise<AiArticleResult> {
    return this.request<AiArticleResult>('/ai/articles', 'POST', { prompt, withCover });
  }

  /** Generates an image and stores it: cover → use key; content → use url. */
  generateImage(prompt: string, usage: NewsImageUsage): Promise<NewsImageResult> {
    return this.request<NewsImageResult>('/ai/images', 'POST', { prompt, usage });
  }

  /** Review proposal for an article (nothing is saved). */
  reviewArticle(articleId: number, instructions?: string): Promise<AiReviewResult> {
    return this.request<AiReviewResult>(`/ai/articles/${articleId}/review`, 'POST', { instructions: instructions || null });
  }

  // --- Roles (for the allowed-roles selector; GET /roles is open to any logged user) ---

  /** Lists every role. */
  listRoles(): Promise<RoleInfo[]> {
    return this.request<RoleInfo[]>('/roles', 'GET');
  }
}

export const newsService = new NewsService();
export default NewsService;
