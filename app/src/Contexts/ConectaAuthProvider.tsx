import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import AuthContext, { AuthProvider } from './AuthContext';
import type { AuthContextType } from './AuthContext';
import { authService } from '../Services/authService';
import type { UserInfo } from '../types/auth';
import { useAuth } from '../hooks/useAuth';
import { newsService } from '../Services/newsService';
import { alertService } from '../Services/alertService';
import { pushService } from '../Services/pushService';
import { offlineCache } from '../Services/offlineCache';
import type { CachedUser } from '../Services/offlineCache';

const OFFLINE_ERROR = 'offline';

/** Keeps the offline cache in sync with the shared session (backoffice + app use the same token). */
const SessionSync = () => {
  const { user, logout } = useAuth();

  // A different user on this device never sees the previous user's cached (possibly restricted) news
  useEffect(() => {
    if (!user) return;
    const cached = offlineCache.getUser();
    if (cached && cached.userId !== user.userId) offlineCache.clear();
    offlineCache.saveUser({ userId: user.userId, name: user.name, email: user.email });
  }, [user]);

  // 401 on a news request ends the session and drops the cache
  useEffect(() => {
    newsService.setOnUnauthorized(() => {
      offlineCache.clear();
      logout();
    });
    alertService.setOnUnauthorized(() => {
      offlineCache.clear();
      logout();
    });
    return () => {
      newsService.setOnUnauthorized(undefined);
      alertService.setOnUnauthorized(undefined);
    };
  }, [logout]);

  return null;
};

const toUser = (cached: CachedUser): UserInfo => ({
  userId: cached.userId,
  name: cached.name,
  email: cached.email,
  isAdmin: false,
  isActive: true,
  roles: [],
  createdAt: '',
  updatedAt: '',
});

/**
 * Session while the app starts without internet: the plain AuthProvider would call /auth/me, fail
 * and drop the token. Here the stored token and the cached profile keep the user in, so the cached
 * feed and articles can be read. Account actions need the network.
 */
const OfflineSessionProvider = ({ cachedUser, children }: { cachedUser: CachedUser; children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() => authService.getToken());
  const user = useMemo(() => (token ? toUser(cachedUser) : null), [token, cachedUser]);

  const offline = useCallback(async (): Promise<never> => {
    throw new Error(OFFLINE_ERROR);
  }, []);
  const logout = useCallback(() => {
    authService.setToken(null);
    offlineCache.clear();
    setToken(null);
  }, []);
  const refreshUser = useCallback(async () => user, [user]);
  const clearError = useCallback(() => undefined, []);

  const value = useMemo<AuthContextType>(
    () => ({
      token,
      user,
      isAuthenticated: token !== null && user !== null,
      isAdmin: false,
      isLoading: false,
      loading: false,
      error: null,
      login: offline,
      register: offline,
      logout,
      refreshUser,
      updateProfile: offline,
      changePassword: offline,
      forgotPassword: offline,
      resetPassword: offline,
      clearError,
    }),
    [token, user, offline, logout, refreshUser, clearError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

const startsOffline = (): CachedUser | null => {
  if (typeof navigator === 'undefined' || navigator.onLine !== false) return null;
  if (!authService.getToken()) return null;
  return offlineCache.getUser();
};

/**
 * Auth for the Conecta app: wraps the app's own AuthProvider (session shared with the backoffice
 * through the `abipesca_token` localStorage key). When the app is
 * opened offline with a stored session it uses the cached profile until the connection returns.
 */
export const ConectaAuthProvider = ({ children }: { children: ReactNode }) => {
  const initial = useRef<CachedUser | null>(startsOffline());
  const [offlineUser, setOfflineUser] = useState<CachedUser | null>(initial.current);

  useEffect(() => {
    if (!offlineUser) return undefined;
    // Back online: mount the real AuthProvider, which validates the token with /auth/me
    const goOnline = () => setOfflineUser(null);
    window.addEventListener('online', goOnline);
    return () => window.removeEventListener('online', goOnline);
  }, [offlineUser]);

  if (offlineUser) return <OfflineSessionProvider cachedUser={offlineUser}>{children}</OfflineSessionProvider>;

  return (
    <AuthProvider>
      <SessionSync />
      {children}
    </AuthProvider>
  );
};

/**
 * Sign out from the app: stops push on this device (best effort, with the token read before it is
 * cleared — FR-016), drops the offline cache and the shared session
 */
export const useSignOut = (): (() => void) => {
  const { logout } = useAuth();
  return useCallback(() => {
    void pushService.unsubscribe(authService.getToken());
    offlineCache.clear();
    logout();
  }, [logout]);
};

export default ConectaAuthProvider;
