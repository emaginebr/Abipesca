import { createContext, useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { newsService } from '../Services/newsService';
import type { ArticleInfo, ArticleSummaryInfo, CachedValue, CategoryInfo, NewsPagedResult, NewsQuery, TagInfo } from '../types/news';

export interface NewsContextType {
  /** Category tree (flat with parentId) — the feed's "editorias" */
  categories: CategoryInfo[];
  /** Popular tags (Explore) */
  popularTags: TagInfo[];
  loading: boolean;
  error: string | null;
  /** Loads categories and popular tags once (no-op when already loaded, unless `force`) */
  loadTaxonomy: (force?: boolean) => Promise<void>;
  /** Feed page of a category (`null` = all); page 1 falls back to the offline cache */
  getFeed: (category: string | null, page?: number) => Promise<CachedValue<NewsPagedResult<ArticleSummaryInfo>>>;
  /** Article by slug; falls back to the offline cache */
  getArticle: (slug: string) => Promise<CachedValue<ArticleInfo>>;
  /** Free search / tag search (online only) */
  search: (query: NewsQuery) => Promise<NewsPagedResult<ArticleSummaryInfo>>;
  /** Total of visible articles */
  getTotalCount: () => Promise<number>;
  clearError: () => void;
}

const NewsContext = createContext<NewsContextType | undefined>(undefined);

export const NewsProvider = ({ children }: { children: ReactNode }) => {
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [popularTags, setPopularTags] = useState<TagInfo[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTaxonomy = useCallback(
    async (force = false): Promise<void> => {
      if (loaded && !force) return;
      setLoading(true);
      setError(null);
      try {
        const [tree, tags] = await Promise.all([newsService.getCategoryTree(), newsService.getPopularTags()]);
        setCategories(tree);
        setPopularTags(tags);
        setLoaded(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    },
    [loaded],
  );

  const getFeed = useCallback((category: string | null, page = 1) => newsService.getFeed(category, page), []);
  const getArticle = useCallback((slug: string) => newsService.getArticle(slug), []);
  const search = useCallback((query: NewsQuery) => newsService.search(query), []);
  const getTotalCount = useCallback(() => newsService.getTotalCount(), []);
  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<NewsContextType>(
    () => ({ categories, popularTags, loading, error, loadTaxonomy, getFeed, getArticle, search, getTotalCount, clearError }),
    [categories, popularTags, loading, error, loadTaxonomy, getFeed, getArticle, search, getTotalCount, clearError],
  );

  return <NewsContext.Provider value={value}>{children}</NewsContext.Provider>;
};

export default NewsContext;
