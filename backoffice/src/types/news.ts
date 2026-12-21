/** News Types — contract of the Abipesca API news module (/news/articles, /news/categories, /news/tags, /news/images). */

export type { RoleInfo } from './auth';

/** Paged result of the news module (backend PagedResult<T>) */
export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalCount: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

/** Article status (backend enum ArticleStatus). */
export const ArticleStatus = {
  Draft: 1,
  Review: 2,
  Scheduled: 3,
  Published: 4,
  Archived: 5,
} as const;
export type ArticleStatusValue = (typeof ArticleStatus)[keyof typeof ArticleStatus];

/** Content type (backend enum ContentType). The backoffice always writes HTML. */
export const ContentType = {
  Html: 1,
  Markdown: 2,
} as const;

/** Category reference embedded in an article */
export interface ArticleCategoryRef {
  categoryId: number;
  slug: string;
  title: string;
}

/** Tag reference embedded in an article */
export interface ArticleTagRef {
  slug: string;
  title: string;
}

/** Author reference embedded in an article */
export interface ArticleAuthorRef {
  userId: number;
  name: string;
}

/** Article list item (no content) */
export interface ArticleSummaryInfo {
  articleId: number;
  slug: string;
  title: string;
  summary: string | null;
  coverImageUrl: string | null;
  status: number;
  publishedAt: string | null;
  category: ArticleCategoryRef;
  tags: ArticleTagRef[];
  author: ArticleAuthorRef;
}

/** Full article (admin view) */
export interface ArticleInfo extends ArticleSummaryInfo {
  content: string;
  contentType: number;
  /** Role slugs allowed to read; empty = public */
  roles: string[];
  createdAt: string;
  updatedAt: string;
  coverImageKey: string | null;
}

/** Create / update body. Tags are titles (created on the fly by the backend); roles are role slugs. */
export interface ArticleInsertInfo {
  title: string;
  slug: string | null;
  summary: string | null;
  content: string;
  contentType: number;
  categoryId: number;
  coverImageKey: string | null;
  tags: string[];
  roles: string[];
}

/** Body of POST /news/articles/{id}/publish — null publishes now, a future date schedules. */
export interface ArticlePublishInfo {
  publishedAt: string | null;
}

/** Query string of GET /news/articles */
export interface ArticleSearchParams {
  status?: number | null;
  categoryId?: number | null;
  tag?: string | null;
  authorId?: number | null;
  q?: string | null;
  page?: number;
  pageSize?: number;
}

/** Transition actions available on an article */
export type ArticleAction = 'publish' | 'unpublish' | 'archive' | 'restore' | 'submit' | 'reject';

/** Category (flat list item; the tree is built from parentId) */
export interface CategoryInfo {
  categoryId: number;
  parentId: number | null;
  slug: string;
  title: string;
  sortOrder: number;
  articleCount: number;
}

/** Category create / update body */
export interface CategoryInsertInfo {
  title: string;
  parentId: number | null;
  sortOrder: number | null;
}

/** Category node of the tree built on the client */
export interface CategoryNode extends CategoryInfo {
  depth: number;
  children: CategoryNode[];
}

/** Tag with its number of articles */
export interface TagInfo {
  tagId: number;
  slug: string;
  title: string;
  articleCount: number;
}

/** Tag create / update body */
export interface TagInsertInfo {
  title: string;
}

/** Query string of GET /news/tags */
export interface TagSearchParams {
  q?: string | null;
  page?: number;
  pageSize?: number;
}

/** Image upload usage */
export type NewsImageUsage = 'cover' | 'content';

/** Result of POST /news/images: key → coverImageKey; url → content / preview */
export interface NewsImageResult {
  key: string;
  url: string;
}

/** Page size limit enforced by the backend (NewsSettings.MAX_PAGE_SIZE) */
export const NEWS_MAX_PAGE_SIZE = 50;

// --- AI (Qwen via the backend /ai routes; NewsEditor only) ---

/** GET /ai/status — what is enabled and how many generations the user has left today */
export interface AiStatusInfo {
  textEnabled: boolean;
  imageEnabled: boolean;
  textRemaining: number;
  imageRemaining: number;
}

/** POST /ai/articles body */
export interface AiArticleRequest {
  prompt: string;
  withCover: boolean;
}

/** POST /ai/articles result: the Draft created plus non-fatal warnings (e.g. cover failed) */
export interface AiArticleResult {
  article: ArticleInfo;
  warnings: string[];
}

/** POST /ai/articles/{id}/review result: a proposal, never saved by the backend */
export interface AiReviewResult {
  title: string;
  summary: string;
  content: string;
}
