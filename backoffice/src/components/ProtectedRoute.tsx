import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../lib/constants';

interface ProtectedRouteProps {
  children: React.ReactNode;
  redirectTo?: string;
  /** When true, non-admin users are sent to the dashboard. */
  requireAdmin?: boolean;
  /** Role slug required to enter (admins always pass); others are sent to the dashboard. */
  requireRole?: string;
}

export function ProtectedRoute({ children, redirectTo = ROUTES.LOGIN, requireAdmin = false, requireRole }: ProtectedRouteProps) {
  const { isAuthenticated, isAdmin, isLoading, hasRole } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      sessionStorage.setItem('redirectAfterLogin', location.pathname + location.search);
    }
  }, [isLoading, isAuthenticated, location]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary motion-reduce:animate-none"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  if (requireRole && !hasRole(requireRole)) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return <>{children}</>;
}
