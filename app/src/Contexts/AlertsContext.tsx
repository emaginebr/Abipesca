import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { alertService } from '../Services/alertService';
import { isNetworkError } from '../Services/newsService';
import { useAuth } from '../hooks/useAuth';
import type { MemberAlertInfo } from '../types/alerts';

/** Interval of the unread-count refresh while the app is open */
export const UNREAD_REFRESH_MS = 5 * 60 * 1000;

interface AlertsContextType {
  alerts: MemberAlertInfo[];
  unreadCount: number;
  /** The feed was loaded at least once in this session */
  loaded: boolean;
  loading: boolean;
  /** `offline` (network failure without cache) or the API message */
  error: string | null;
  /** The list on screen came from the offline cache */
  fromCache: boolean;
  /** ISO timestamp of the cached list */
  savedAt: string | null;
  markingRead: boolean;
  /** GET /me/alerts (first page) with offline fallback */
  loadAlerts: () => Promise<void>;
  /** GET /me/alerts/unread-count (badge of the tab) */
  refreshUnread: () => Promise<void>;
  /** POST /me/alerts/read; returns false on failure */
  markAllRead: () => Promise<boolean>;
  clearError: () => void;
}

const AlertsContext = createContext<AlertsContextType | undefined>(undefined);

/**
 * Member alerts of the Conecta app (specs/013-member-alerts): feed, unread counter for the tab badge
 * and "mark all read". Must sit inside the auth provider: it only talks to the API with a session.
 */
export const AlertsProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, user } = useAuth();
  const [alerts, setAlerts] = useState<MemberAlertInfo[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [markingRead, setMarkingRead] = useState(false);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await alertService.getFeedCached();
      setAlerts(result.data.items ?? []);
      setUnreadCount(result.data.unreadCount ?? 0);
      setFromCache(result.fromCache);
      setSavedAt(result.savedAt);
      setLoaded(true);
    } catch (err) {
      setError(isNetworkError(err) ? 'offline' : err instanceof Error ? err.message : 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshUnread = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    try {
      setUnreadCount(await alertService.getUnreadCount());
    } catch {
      // The badge is best effort; the list shows the errors
    }
  }, []);

  const markAllRead = useCallback(async (): Promise<boolean> => {
    setMarkingRead(true);
    try {
      await alertService.markAllRead();
      setUnreadCount(0);
      setAlerts((current) => current.map((alert) => (alert.isNew ? { ...alert, isNew: false } : alert)));
      return true;
    } catch {
      return false;
    } finally {
      setMarkingRead(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  // Another account (or sign out) never sees the previous member's list
  const userId = user?.userId ?? null;
  useEffect(() => {
    setAlerts([]);
    setUnreadCount(0);
    setLoaded(false);
    setFromCache(false);
    setSavedAt(null);
    setError(null);
  }, [userId]);

  // Badge: on sign in, when the app comes back to the foreground and periodically
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    void refreshUnread();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshUnread();
    };
    const interval = setInterval(() => void refreshUnread(), UNREAD_REFRESH_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [isAuthenticated, userId, refreshUnread]);

  const value = useMemo<AlertsContextType>(
    () => ({
      alerts,
      unreadCount,
      loaded,
      loading,
      error,
      fromCache,
      savedAt,
      markingRead,
      loadAlerts,
      refreshUnread,
      markAllRead,
      clearError,
    }),
    [alerts, unreadCount, loaded, loading, error, fromCache, savedAt, markingRead, loadAlerts, refreshUnread, markAllRead, clearError],
  );

  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>;
};

export default AlertsContext;
