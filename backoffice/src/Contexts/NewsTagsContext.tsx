import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import { newsService } from '../Services/newsService';
import type { PagedResult, TagInfo, TagInsertInfo, TagSearchParams } from '../types/news';

export interface NewsTagsContextType {
  // State
  page: PagedResult<TagInfo> | null;
  lastParams: TagSearchParams;
  loading: boolean;
  error: string | null;
  // State management
  loadTags: (params?: TagSearchParams) => Promise<void>;
  refreshTags: () => Promise<void>;
  clearError: () => void;
  // API methods (throw NewsApiError on failure)
  searchTags: (params: TagSearchParams) => Promise<PagedResult<TagInfo>>;
  createTag: (data: TagInsertInfo) => Promise<TagInfo>;
  updateTag: (tagId: number, data: TagInsertInfo) => Promise<TagInfo>;
  deleteTag: (tagId: number) => Promise<void>;
  mergeTag: (tagId: number, targetId: number) => Promise<TagInfo>;
}

const NewsTagsContext = createContext<NewsTagsContextType | undefined>(undefined);

export const NewsTagsProvider = ({ children }: { children: ReactNode }) => {
  const [page, setPage] = useState<PagedResult<TagInfo> | null>(null);
  const [lastParams, setLastParams] = useState<TagSearchParams>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleError = useCallback((err: unknown): never => {
    setError(err instanceof Error ? err.message : 'Unknown error');
    throw err;
  }, []);

  const loadTags = useCallback(async (params: TagSearchParams = {}): Promise<void> => {
    setLoading(true);
    setError(null);
    setLastParams(params);
    try {
      setPage(await newsService.searchTags(params));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshTags = useCallback(() => loadTags(lastParams), [loadTags, lastParams]);

  const clearError = useCallback(() => setError(null), []);

  /** Search without touching the page state (used by the article editor's tag picker). */
  const searchTags = useCallback((params: TagSearchParams) => newsService.searchTags(params), []);

  const createTag = useCallback(
    async (data: TagInsertInfo): Promise<TagInfo> => {
      try {
        return await newsService.createTag(data);
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError]
  );

  const updateTag = useCallback(
    async (tagId: number, data: TagInsertInfo): Promise<TagInfo> => {
      try {
        const updated = await newsService.updateTag(tagId, data);
        setPage((prev) => (prev ? { ...prev, items: prev.items.map((t) => (t.tagId === tagId ? updated : t)) } : prev));
        return updated;
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError]
  );

  const deleteTag = useCallback(
    async (tagId: number): Promise<void> => {
      try {
        await newsService.deleteTag(tagId);
      } catch (err) {
        handleError(err);
      }
    },
    [handleError]
  );

  const mergeTag = useCallback(
    async (tagId: number, targetId: number): Promise<TagInfo> => {
      try {
        return await newsService.mergeTag(tagId, targetId);
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError]
  );

  const value = useMemo<NewsTagsContextType>(
    () => ({
      page, lastParams, loading, error,
      loadTags, refreshTags, clearError, searchTags, createTag, updateTag, deleteTag, mergeTag,
    }),
    [page, lastParams, loading, error, loadTags, refreshTags, clearError, searchTags, createTag, updateTag, deleteTag, mergeTag]
  );

  return <NewsTagsContext.Provider value={value}>{children}</NewsTagsContext.Provider>;
};

export default NewsTagsContext;
