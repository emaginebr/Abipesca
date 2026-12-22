import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authService } from '../Services/authService';
import { newsService } from '../Services/newsService';
import { alertService } from '../Services/alertService';
import type {
  AuthResult,
  ChangePasswordInfo,
  LoginInfo,
  ProfileUpdateInfo,
  RegisterInfo,
  ResetPasswordInfo,
  UserInfo,
} from '../types/auth';

export interface AuthContextType {
  // State
  token: string | null;
  user: UserInfo | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  /** Alias of isLoading (react-arch convention) */
  loading: boolean;
  error: string | null;
  // Methods
  login: (data: LoginInfo) => Promise<AuthResult>;
  register: (data: RegisterInfo) => Promise<AuthResult>;
  logout: () => void;
  refreshUser: () => Promise<UserInfo | null>;
  updateProfile: (data: ProfileUpdateInfo) => Promise<UserInfo>;
  changePassword: (data: ChangePasswordInfo) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (data: ResetPasswordInfo) => Promise<void>;
  clearError: () => void;
  /** True when the user is admin or has the role slug (case-insensitive). */
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() => authService.getToken());
  const [user, setUser] = useState<UserInfo | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => authService.getToken() !== null);
  const [error, setError] = useState<string | null>(null);

  const handleError = useCallback((err: unknown): never => {
    setError(err instanceof Error ? err.message : 'Unknown error');
    throw err;
  }, []);

  const logout = useCallback(() => {
    authService.setToken(null);
    setToken(null);
    setUser(null);
  }, []);

  // Any 401 on an authenticated request ends the session.
  useEffect(() => {
    authService.setOnUnauthorized(logout);
    newsService.setOnUnauthorized(logout);
    alertService.setOnUnauthorized(logout);
    return () => {
      authService.setOnUnauthorized(undefined);
      newsService.setOnUnauthorized(undefined);
      alertService.setOnUnauthorized(undefined);
    };
  }, [logout]);

  const applyAuthResult = useCallback((result: AuthResult) => {
    authService.setToken(result.token);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const refreshUser = useCallback(async (): Promise<UserInfo | null> => {
    if (!authService.getToken()) {
      setUser(null);
      return null;
    }
    try {
      setError(null);
      const me = await authService.getMe();
      setUser(me);
      return me;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      return null;
    }
  }, []);

  // Load /auth/me on start when a token is stored.
  useEffect(() => {
    if (!authService.getToken()) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    authService
      .getMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        // 401 already triggers logout; other errors also drop the session.
        if (!cancelled) logout();
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [logout]);

  const login = useCallback(
    async (data: LoginInfo): Promise<AuthResult> => {
      try {
        setError(null);
        const result = await authService.login(data);
        applyAuthResult(result);
        return result;
      } catch (err) {
        return handleError(err);
      }
    },
    [applyAuthResult, handleError]
  );

  const register = useCallback(
    async (data: RegisterInfo): Promise<AuthResult> => {
      try {
        setError(null);
        const result = await authService.register(data);
        applyAuthResult(result);
        return result;
      } catch (err) {
        return handleError(err);
      }
    },
    [applyAuthResult, handleError]
  );

  const updateProfile = useCallback(
    async (data: ProfileUpdateInfo): Promise<UserInfo> => {
      try {
        setError(null);
        const updated = await authService.updateMe(data);
        setUser(updated);
        return updated;
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError]
  );

  const changePassword = useCallback(
    async (data: ChangePasswordInfo): Promise<void> => {
      try {
        setError(null);
        await authService.changePassword(data);
      } catch (err) {
        handleError(err);
      }
    },
    [handleError]
  );

  const forgotPassword = useCallback(
    async (email: string): Promise<void> => {
      try {
        setError(null);
        await authService.forgotPassword(email);
      } catch (err) {
        handleError(err);
      }
    },
    [handleError]
  );

  const resetPassword = useCallback(
    async (data: ResetPasswordInfo): Promise<void> => {
      try {
        setError(null);
        await authService.resetPassword(data);
      } catch (err) {
        handleError(err);
      }
    },
    [handleError]
  );

  const clearError = useCallback(() => setError(null), []);

  const hasRole = useCallback(
    (role: string): boolean => {
      if (!user) return false;
      if (user.isAdmin) return true;
      const wanted = role.trim().toLowerCase();
      return (user.roles ?? []).some((r) => r.trim().toLowerCase() === wanted);
    },
    [user]
  );

  const value = useMemo<AuthContextType>(
    () => ({
      token,
      user,
      isAuthenticated: token !== null && user !== null,
      isAdmin: user?.isAdmin === true,
      isLoading,
      loading: isLoading,
      error,
      login,
      register,
      logout,
      refreshUser,
      updateProfile,
      changePassword,
      forgotPassword,
      resetPassword,
      clearError,
      hasRole,
    }),
    [token, user, isLoading, error, login, register, logout, refreshUser, updateProfile, changePassword, forgotPassword, resetPassword, clearError, hasRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
