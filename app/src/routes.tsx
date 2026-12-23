import { Navigate, Route, Routes } from 'react-router-dom';
import { PlainLayout } from './components/layout/PlainLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { PublicOnlyRoute } from './components/layout/PublicOnlyRoute';
import { TabLayout } from './components/layout/TabLayout';
import { ArticlePage } from './pages/ArticlePage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { ExplorePage } from './pages/ExplorePage';
import { FeedPage } from './pages/FeedPage';
import { ProfilePage } from './pages/ProfilePage';
import { AlertsPage } from './pages/AlertsPage';
import { SplashPage } from './pages/SplashPage';
import { WelcomePage } from './pages/WelcomePage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';

/**
 * Routes of the app under /app/ (contracts/app.md): / · /login · /forgot-password ·
 * /welcome · /feed · /news/:slug · /explore · /alerts · /profile · /change-password.
 * /register only redirects to /login: self-signup was removed (spec 016).
 */
export const AppRoutes = () => (
  <Routes>
    <Route element={<PlainLayout />}>
      <Route index element={<SplashPage />} />
      <Route element={<PublicOnlyRoute />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<Navigate to="/login" replace />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute />}>
      <Route element={<PlainLayout />}>
        <Route path="welcome" element={<WelcomePage />} />
        <Route path="news/:slug" element={<ArticlePage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
      </Route>
      <Route element={<TabLayout />}>
        <Route path="feed" element={<FeedPage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="alerts" element={<AlertsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default AppRoutes;
