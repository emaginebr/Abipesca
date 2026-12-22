import type { ArticleInfo, ArticleSummaryInfo, NewsPagedResult } from '../types/news';

/**
 * Offline cache of the Conecta app (localStorage), per specs/005-conecta-pwa/data-model.md:
 * - `conecta_feed_{categorySlug|all}`: first page of the feed per category + savedAt
 * - `conecta_article_{slug}`: last opened articles + savedAt, at most 20 (LRU)
 * - `conecta_user`: name/e-mail to open the app without internet
 * - `conecta_alerts`: last page of the member's alerts (specs/013-member-alerts)
 * Everything is removed on logout (content may be restricted by role).
 */

export const FEED_PREFIX = 'conecta_feed_';
export const ARTICLE_PREFIX = 'conecta_article_';
export const USER_KEY = 'conecta_user';
export const ALERTS_KEY = 'conecta_alerts';
export const MAX_CACHED_ARTICLES = 20;

/** Stored envelope */
export interface Stored<T> {
  data: T;
  /** ISO timestamp of when the data came from the network */
  savedAt: string;
  /** Monotonic stamp of the last use (LRU order) */
  usedAt: number;
}

/** Profile kept to open the app offline (name/e-mail only) */
export interface CachedUser {
  userId: number;
  name: string;
  email: string;
}

let lastStamp = 0;
/** Strictly increasing stamp, so two uses in the same millisecond keep their order */
const nextStamp = (): number => {
  const current = Date.now();
  lastStamp = current > lastStamp ? current : lastStamp + 1;
  return lastStamp;
};

const read = <T>(key: string): Stored<T> | null => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Stored<T>> | null;
    if (!parsed || typeof parsed !== 'object' || !('data' in parsed)) return null;
    return {
      data: parsed.data as T,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '',
      usedAt: typeof parsed.usedAt === 'number' ? parsed.usedAt : 0,
    };
  } catch {
    return null;
  }
};

const write = <T>(key: string, value: Stored<T>): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Quota exceeded or storage unavailable: the cache is best effort
    return false;
  }
};

const fresh = <T>(data: T): Stored<T> => ({ data, savedAt: new Date().toISOString(), usedAt: nextStamp() });

const keysWithPrefix = (prefix: string): string[] => {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key && key.startsWith(prefix)) keys.push(key);
  }
  return keys;
};

const feedKey = (category: string | null | undefined): string => `${FEED_PREFIX}${category || 'all'}`;
const articleKey = (slug: string): string => `${ARTICLE_PREFIX}${slug}`;

/** Article keys, most recently used first */
const articlesByUse = (): { key: string; usedAt: number }[] =>
  keysWithPrefix(ARTICLE_PREFIX)
    .map((key) => ({ key, usedAt: read<ArticleInfo>(key)?.usedAt ?? 0 }))
    .sort((a, b) => b.usedAt - a.usedAt);

/** Offline cache operations (feed per category, LRU of articles, cached profile) */
export const offlineCache = {
  /** Stores the first page of the feed of a category (`null` = all) */
  saveFeed(category: string | null | undefined, page: NewsPagedResult<ArticleSummaryInfo>): void {
    write(feedKey(category), fresh(page));
  },

  /** Reads the first page of the feed of a category */
  getFeed(category: string | null | undefined): Stored<NewsPagedResult<ArticleSummaryInfo>> | null {
    return read<NewsPagedResult<ArticleSummaryInfo>>(feedKey(category));
  },

  /** Stores an opened article and evicts the least recently used beyond the limit */
  saveArticle(article: ArticleInfo): void {
    const key = articleKey(article.slug);
    if (!write(key, fresh(article))) {
      // Storage full: drop the older half and try once more
      offlineCache.evictArticles(Math.floor(MAX_CACHED_ARTICLES / 2));
      write(key, fresh(article));
    }
    offlineCache.evictArticles(MAX_CACHED_ARTICLES);
  },

  /** Reads a cached article; reading counts as a use (moves it to the front of the LRU) */
  getArticle(slug: string): Stored<ArticleInfo> | null {
    const key = articleKey(slug);
    const stored = read<ArticleInfo>(key);
    if (!stored) return null;
    const touched: Stored<ArticleInfo> = { ...stored, usedAt: nextStamp() };
    write(key, touched);
    return touched;
  },

  /** Keeps only the `limit` most recently used articles */
  evictArticles(limit: number = MAX_CACHED_ARTICLES): void {
    articlesByUse()
      .slice(limit)
      .forEach(({ key }) => localStorage.removeItem(key));
  },

  /** Slugs of the cached articles, most recently used first */
  cachedArticleSlugs(): string[] {
    return articlesByUse().map(({ key }) => key.slice(ARTICLE_PREFIX.length));
  },

  /** Stores the profile used to open the app without internet */
  saveUser(user: CachedUser): void {
    write(USER_KEY, fresh<CachedUser>({ userId: user.userId, name: user.name, email: user.email }));
  },

  /** Reads the cached profile */
  getUser(): CachedUser | null {
    return read<CachedUser>(USER_KEY)?.data ?? null;
  },

  /** Stores the last list of the member's alerts */
  saveAlerts<T>(feed: T): void {
    write(ALERTS_KEY, fresh<T>(feed));
  },

  /** Reads the last list of the member's alerts */
  getAlerts<T>(): Stored<T> | null {
    return read<T>(ALERTS_KEY);
  },

  /** Removes every cached item of the app (logout) */
  clear(): void {
    [...keysWithPrefix(FEED_PREFIX), ...keysWithPrefix(ARTICLE_PREFIX), USER_KEY, ALERTS_KEY].forEach((key) =>
      localStorage.removeItem(key),
    );
  },
};

export default offlineCache;
