import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import { newsService } from '../Services/newsService';
import type {
  AiArticleResult,
  AiReviewResult,
  AiStatusInfo,
  ArticleAction,
  ArticleInfo,
  ArticleInsertInfo,
  ArticleSearchParams,
  ArticleSummaryInfo,
  NewsImageResult,
  NewsImageUsage,
  PagedResult,
  RoleInfo,
} from '../types/news';

export interface NewsArticlesContextType {
  // State
  page: PagedResult<ArticleSummaryInfo> | null;
  lastParams: ArticleSearchParams;
  loading: boolean;
  error: string | null;
  // State management
  loadArticles: (params?: ArticleSearchParams) => Promise<void>;
  refreshArticles: () => Promise<void>;
  clearError: () => void;
  // API methods (throw NewsApiError on failure)
  getArticle: (articleId: number) => Promise<ArticleInfo>;
  createArticle: (data: ArticleInsertInfo) => Promise<ArticleInfo>;
  updateArticle: (articleId: number, data: ArticleInsertInfo) => Promise<ArticleInfo>;
  /** Publish now (publishedAt null) or schedule (future ISO date). */
  publishArticle: (articleId: number, publishedAt?: string | null) => Promise<ArticleInfo>;
  transitionArticle: (articleId: number, action: Exclude<ArticleAction, 'publish'>) => Promise<ArticleInfo>;
  deleteArticle: (articleId: number) => Promise<void>;
  uploadImage: (file: File, usage: NewsImageUsage) => Promise<NewsImageResult>;
  listRoles: () => Promise<RoleInfo[]>;
  // AI (backend /ai routes; 503 off, 429 daily quota, 502 provider failure)
  getAiStatus: () => Promise<AiStatusInfo>;
  generateArticle: (prompt: string, withCover: boolean) => Promise<AiArticleResult>;
  generateImage: (prompt: string, usage: NewsImageUsage) => Promise<NewsImageResult>;
  reviewArticle: (articleId: number, instructions?: string) => Promise<AiReviewResult>;
}

const NewsArticlesContext = createContext<NewsArticlesContextType | undefined>(undefined);

export const NewsArticlesProvider = ({ children }: { children: ReactNode }) => {
  const [page, setPage] = useState<PagedResult<ArticleSummaryInfo> | null>(null);
  const [lastParams, setLastParams] = useState<ArticleSearchParams>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleError = useCallback((err: unknown): never => {
    setError(err instanceof Error ? err.message : 'Unknown error');
    throw err;
  }, []);

  const loadArticles = useCallback(async (params: ArticleSearchParams = {}): Promise<void> => {
    setLoading(true);
    setError(null);
    setLastParams(params);
    try {
      setPage(await newsService.searchArticles(params));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshArticles = useCallback(() => loadArticles(lastParams), [loadArticles, lastParams]);

  const clearError = useCallback(() => setError(null), []);

  /** Replaces a row of the current page with the returned article (keeps the page consistent). */
  const replaceInPage = useCallback((article: ArticleInfo) => {
    setPage((prev) =>
      prev ? { ...prev, items: prev.items.map((i) => (i.articleId === article.articleId ? article : i)) } : prev
    );
  }, []);

  const getArticle = useCallback(
    async (articleId: number): Promise<ArticleInfo> => {
      try {
        return await newsService.getArticle(articleId);
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError]
  );

  const createArticle = useCallback(
    async (data: ArticleInsertInfo): Promise<ArticleInfo> => {
      try {
        setError(null);
        return await newsService.createArticle(data);
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError]
  );

  const updateArticle = useCallback(
    async (articleId: number, data: ArticleInsertInfo): Promise<ArticleInfo> => {
      try {
        setError(null);
        const article = await newsService.updateArticle(articleId, data);
        replaceInPage(article);
        return article;
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError, replaceInPage]
  );

  const publishArticle = useCallback(
    async (articleId: number, publishedAt: string | null = null): Promise<ArticleInfo> => {
      try {
        setError(null);
        const article = await newsService.publishArticle(articleId, { publishedAt });
        replaceInPage(article);
        return article;
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError, replaceInPage]
  );

  const transitionArticle = useCallback(
    async (articleId: number, action: Exclude<ArticleAction, 'publish'>): Promise<ArticleInfo> => {
      try {
        setError(null);
        const article = await newsService.transitionArticle(articleId, action);
        replaceInPage(article);
        return article;
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError, replaceInPage]
  );

  const deleteArticle = useCallback(
    async (articleId: number): Promise<void> => {
      try {
        setError(null);
        await newsService.deleteArticle(articleId);
        setPage((prev) =>
          prev
            ? { ...prev, items: prev.items.filter((i) => i.articleId !== articleId), total: Math.max(0, prev.total - 1) }
            : prev
        );
      } catch (err) {
        handleError(err);
      }
    },
    [handleError]
  );

  const uploadImage = useCallback(
    (file: File, usage: NewsImageUsage): Promise<NewsImageResult> => newsService.uploadImage(file, usage),
    []
  );

  const listRoles = useCallback((): Promise<RoleInfo[]> => newsService.listRoles(), []);

  const getAiStatus = useCallback((): Promise<AiStatusInfo> => newsService.getAiStatus(), []);

  const generateArticle = useCallback(
    (prompt: string, withCover: boolean): Promise<AiArticleResult> => newsService.generateArticle(prompt, withCover),
    []
  );

  const generateImage = useCallback(
    (prompt: string, usage: NewsImageUsage): Promise<NewsImageResult> => newsService.generateImage(prompt, usage),
    []
  );

  const reviewArticle = useCallback(
    (articleId: number, instructions?: string): Promise<AiReviewResult> => newsService.reviewArticle(articleId, instructions),
    []
  );

  const value = useMemo<NewsArticlesContextType>(
    () => ({
      page,
      lastParams,
      loading,
      error,
      loadArticles,
      refreshArticles,
      clearError,
      getArticle,
      createArticle,
      updateArticle,
      publishArticle,
      transitionArticle,
      deleteArticle,
      uploadImage,
      listRoles,
      getAiStatus,
      generateArticle,
      generateImage,
      reviewArticle,
    }),
    [page, lastParams, loading, error, loadArticles, refreshArticles, clearError, getArticle, createArticle,
      updateArticle, publishArticle, transitionArticle, deleteArticle, uploadImage, listRoles, getAiStatus,
      generateArticle, generateImage, reviewArticle]
  );

  return <NewsArticlesContext.Provider value={value}>{children}</NewsArticlesContext.Provider>;
};

export default NewsArticlesContext;
