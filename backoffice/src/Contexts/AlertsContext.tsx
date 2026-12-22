import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import { alertService } from '../Services/alertService';
import { newsService } from '../Services/newsService';
import type { AlertInfo, AlertInsertInfo, AlertSearchParams, PagedResult } from '../types/alerts';
import { ArticleStatus, type ArticleSummaryInfo } from '../types/news';

export interface AlertsContextType {
  page: PagedResult<AlertInfo> | null;
  loading: boolean;
  error: string | null;

  loadAlerts: (params?: AlertSearchParams) => Promise<void>;
  refreshAlerts: () => Promise<void>;
  clearError: () => void;
  getAlert: (alertId: number) => Promise<AlertInfo>;
  createAlert: (data: AlertInsertInfo) => Promise<AlertInfo>;
  updateAlert: (alertId: number, data: AlertInsertInfo) => Promise<AlertInfo>;
  deleteAlert: (alertId: number) => Promise<void>;
  /** Published articles for the "Notícia" picker (latest when q has fewer than 2 characters) */
  searchPublishedArticles: (q: string) => Promise<ArticleSummaryInfo[]>;
}

const AlertsContext = createContext<AlertsContextType | undefined>(undefined);

export const AlertsProvider = ({ children }: { children: ReactNode }) => {
  const [page, setPage] = useState<PagedResult<AlertInfo> | null>(null);
  const [lastParams, setLastParams] = useState<AlertSearchParams>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const loadAlerts = useCallback(async (params: AlertSearchParams = {}): Promise<void> => {
    setLoading(true);
    setError(null);
    setLastParams(params);
    try {
      setPage(await alertService.listAlerts(params));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alerts');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAlerts = useCallback(() => loadAlerts(lastParams), [loadAlerts, lastParams]);

  const replaceInPage = useCallback((alert: AlertInfo) => {
    setPage((current) =>
      current
        ? { ...current, items: current.items.map((a) => (a.alertId === alert.alertId ? alert : a)) }
        : current,
    );
  }, []);

  const getAlert = useCallback(async (alertId: number): Promise<AlertInfo> => {
    setError(null);
    try {
      return await alertService.getAlert(alertId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alert');
      throw err;
    }
  }, []);

  const createAlert = useCallback(async (data: AlertInsertInfo): Promise<AlertInfo> => {
    setLoading(true);
    setError(null);
    try {
      return await alertService.createAlert(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create alert');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateAlert = useCallback(
    async (alertId: number, data: AlertInsertInfo): Promise<AlertInfo> => {
      setLoading(true);
      setError(null);
      try {
        const alert = await alertService.updateAlert(alertId, data);
        replaceInPage(alert);
        return alert;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update alert');
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [replaceInPage],
  );

  const deleteAlert = useCallback(async (alertId: number): Promise<void> => {
    setError(null);
    try {
      await alertService.deleteAlert(alertId);
      setPage((current) =>
        current
          ? {
              ...current,
              items: current.items.filter((a) => a.alertId !== alertId),
              total: Math.max(0, current.total - 1),
              totalCount: Math.max(0, current.totalCount - 1),
            }
          : current,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete alert');
      throw err;
    }
  }, []);

  const searchPublishedArticles = useCallback(
    async (q: string): Promise<ArticleSummaryInfo[]> => {
      const term = q.trim();
      const result = await newsService.searchArticles({
        status: ArticleStatus.Published,
        q: term.length >= 2 ? term : null,
        page: 1,
        pageSize: 8,
      });
      return result.items;
    },
    [],
  );

  const value = useMemo<AlertsContextType>(
    () => ({
      page,
      loading,
      error,
      loadAlerts,
      refreshAlerts,
      clearError,
      getAlert,
      createAlert,
      updateAlert,
      deleteAlert,
      searchPublishedArticles,
    }),
    [page, loading, error, loadAlerts, refreshAlerts, clearError, getAlert, createAlert, updateAlert, deleteAlert,
      searchPublishedArticles],
  );

  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>;
};

export default AlertsContext;
