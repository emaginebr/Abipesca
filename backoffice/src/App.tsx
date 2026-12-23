import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './Contexts/AuthContext';
import { NewsArticlesProvider } from './Contexts/NewsArticlesContext';
import { NewsCategoriesProvider } from './Contexts/NewsCategoriesContext';
import { NewsTagsProvider } from './Contexts/NewsTagsContext';
import { I18nextProvider } from 'react-i18next';
import { Toaster } from 'sonner';
import i18n from './i18n';
import { LanguageProvider } from './Contexts/LanguageContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { DashboardPage } from './pages/auth/DashboardPage';
import { ProfilePage } from './pages/auth/ProfilePage';
import { ChangePasswordPage } from './pages/auth/ChangePasswordPage';
import SearchUsersPage from './pages/auth/SearchUsersPage';
import RolesPage from './pages/auth/RolesPage';
import UserEditPage from './pages/auth/UserEditPage';
import UserCreatePage from './pages/auth/UserCreatePage';
import { ArticleListPage } from './pages/news/ArticleListPage';
import { ArticleEditPage } from './pages/news/ArticleEditPage';
import { CategoryPage } from './pages/news/CategoryPage';
import { TagsPage } from './pages/news/TagsPage';
import { AlertListPage } from './pages/alerts/AlertListPage';
import { AlertEditPage } from './pages/alerts/AlertEditPage';
import { AlertsProvider } from './Contexts/AlertsContext';
import { NEWS_EDITOR_ROLE, ROUTES } from './lib/constants';

function AppContent() {
  return (
    <NewsCategoriesProvider>
      <NewsTagsProvider>
      <NewsArticlesProvider>
      <AlertsProvider>
        <Toaster position="bottom-right" richColors />
        <Routes>
          <Route element={<Layout />}>
            {/* Public Routes */}
            <Route path={ROUTES.HOME} element={<HomePage />} />
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            {/* Self-signup removed (spec 016): old links land on the login */}
            <Route path={ROUTES.REGISTER} element={<Navigate to={ROUTES.LOGIN} replace />} />
            <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
            <Route path={`${ROUTES.RESET_PASSWORD}/:token`} element={<ResetPasswordPage />} />
            <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />

            {/* Auth Protected Routes */}
            <Route path={ROUTES.DASHBOARD} element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path={ROUTES.PROFILE} element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path={ROUTES.CHANGE_PASSWORD} element={<ProtectedRoute><ChangePasswordPage /></ProtectedRoute>} />
            <Route path={ROUTES.SEARCH_USERS} element={<ProtectedRoute requireAdmin><SearchUsersPage /></ProtectedRoute>} />
            <Route path={ROUTES.USER_NEW} element={<ProtectedRoute requireAdmin><UserCreatePage /></ProtectedRoute>} />
            <Route path={ROUTES.ROLES}element={<ProtectedRoute requireAdmin><RolesPage /></ProtectedRoute>} />
            <Route path={ROUTES.USER_EDIT} element={<ProtectedRoute requireAdmin><UserEditPage /></ProtectedRoute>} />

            {/* News Protected Routes */}
            <Route path={ROUTES.ARTICLES} element={<ProtectedRoute requireRole={NEWS_EDITOR_ROLE}><ArticleListPage /></ProtectedRoute>} />
            <Route path={ROUTES.ARTICLES_NEW} element={<ProtectedRoute requireRole={NEWS_EDITOR_ROLE}><ArticleEditPage /></ProtectedRoute>} />
            <Route path="/articles/:id" element={<ProtectedRoute requireRole={NEWS_EDITOR_ROLE}><ArticleEditPage /></ProtectedRoute>} />
            <Route path={ROUTES.CATEGORIES} element={<ProtectedRoute requireRole={NEWS_EDITOR_ROLE}><CategoryPage /></ProtectedRoute>} />
            <Route path={ROUTES.TAGS} element={<ProtectedRoute requireRole={NEWS_EDITOR_ROLE}><TagsPage /></ProtectedRoute>} />

            {/* Alerts Protected Routes (same policy as news: editor or admin) */}
            <Route path={ROUTES.ALERTS} element={<ProtectedRoute requireRole={NEWS_EDITOR_ROLE}><AlertListPage /></ProtectedRoute>} />
            <Route path={ROUTES.ALERTS_NEW} element={<ProtectedRoute requireRole={NEWS_EDITOR_ROLE}><AlertEditPage /></ProtectedRoute>} />
            <Route path="/alerts/:id" element={<ProtectedRoute requireRole={NEWS_EDITOR_ROLE}><AlertEditPage /></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
          </Route>
        </Routes>
      </AlertsProvider>
      </NewsArticlesProvider>
      </NewsTagsProvider>
    </NewsCategoriesProvider>
  );
}

function AppWithLanguage() {
  return (
    <BrowserRouter basename="/backoffice">
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <LanguageProvider>
        <AppWithLanguage />
      </LanguageProvider>
    </I18nextProvider>
  );
}

export default App;
