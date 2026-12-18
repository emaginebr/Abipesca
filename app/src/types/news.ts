/** News Types — public news contract read by the ABIPESCA Conecta app (GET /news*). */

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

/** List item (no content) */
export interface ArticleSummaryInfo {
  articleId: number;
  slug: string;
  title: string;
  summary: string | null;
  coverImageUrl: string | null;
  /** Draft=1, Review=2, Scheduled=3, Published=4, Archived=5 */
  status: number;
  publishedAt: string | null;
  category: ArticleCategoryRef;
  tags: ArticleTagRef[];
  author: ArticleAuthorRef;
}

/** Article content type */
export enum ContentTypeEnum {
  Html = 1,
  Markdown = 2,
}

/** Full article (GET /news/{slug}) */
export interface ArticleInfo extends ArticleSummaryInfo {
  content: string;
  contentType: number;
  roles: string[];
  createdAt: string;
  updatedAt: string;
  coverImageKey: string | null;
}

/** Category with visible articles (GET /news/categories/tree — flat list with parentId) */
export interface CategoryInfo {
  categoryId: number;
  parentId: number | null;
  slug: string;
  title: string;
  sortOrder: number;
  articleCount: number;
}

/** Popular tag (GET /news/tags/popular) */
export interface TagInfo {
  tagId: number;
  slug: string;
  title: string;
  articleCount: number;
}

/** Paged result of the API (`total` and `totalCount` carry the same value) */
export interface NewsPagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalCount: number;
  totalPages: number;
}

/** Filters of GET /news (combinable) */
export interface NewsQuery {
  /** Category slug (includes its descendants) */
  category?: string;
  /** Tag slug */
  tag?: string;
  /** Free text */
  q?: string;
  page?: number;
  pageSize?: number;
}

/** A value read either from the network or from the offline cache */
export interface CachedValue<T> {
  data: T;
  /** true when served from localStorage because the network failed */
  fromCache: boolean;
  /** ISO timestamp of when the value was stored (cache only) */
  savedAt: string | null;
}
