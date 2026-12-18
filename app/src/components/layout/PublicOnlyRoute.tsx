import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { SplashLoader } from './SplashLoader';

/** Login/register/forgot: an authenticated user goes straight to the feed */
export const PublicOnlyRoute = () => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <SplashLoader />;
  if (isAuthenticated) return <Navigate to="/feed" replace />;
  return <Outlet />;
};

export default PublicOnlyRoute;
