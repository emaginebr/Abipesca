import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { SplashLoader } from './SplashLoader';

/** sessionStorage key with the route to return to after login (same convention as the backoffice) */
export const REDIRECT_KEY = 'redirectAfterLogin';

/**
 * Only authenticated users get through. Without a session the requested route is saved in
 * sessionStorage('redirectAfterLogin') and the user goes to /login.
 */
export const ProtectedRoute = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <SplashLoader />;

  if (!isAuthenticated) {
    try {
      sessionStorage.setItem(REDIRECT_KEY, `${location.pathname}${location.search}`);
    } catch {
      // storage unavailable: the user lands on the feed after login
    }
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

/** Reads and clears the saved redirect (always an in-app path) */
export const consumeRedirect = (fallback = '/welcome'): string => {
  try {
    const target = sessionStorage.getItem(REDIRECT_KEY);
    sessionStorage.removeItem(REDIRECT_KEY);
    if (target && target.startsWith('/') && !target.startsWith('//') && target !== '/login') return target;
  } catch {
    // ignore
  }
  return fallback;
};

export default ProtectedRoute;
