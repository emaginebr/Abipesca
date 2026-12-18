import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import { describe, expect, it, vi } from 'vitest';
import AuthContext from '../../Contexts/AuthContext';
import type { AuthContextType } from '../../Contexts/AuthContext';
import i18n from '../../i18n';
import { ProtectedRoute, REDIRECT_KEY, consumeRedirect } from './ProtectedRoute';

const authValue = (overrides: Partial<AuthContextType>): AuthContextType => ({
  token: null,
  user: null,
  isAuthenticated: false,
  isAdmin: false,
  isLoading: false,
  loading: false,
  error: null,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshUser: vi.fn(),
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
  clearError: vi.fn(),
  ...overrides,
});

const renderAt = (path: string, auth: AuthContextType) =>
  render(
    <I18nextProvider i18n={i18n}>
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/login" element={<p>login screen</p>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/feed" element={<p>feed screen</p>} />
              <Route path="/news/:slug" element={<p>article screen</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </I18nextProvider>,
  );

describe('ProtectedRoute', () => {
  it('redirects to /login without a session and remembers the requested route', () => {
    renderAt('/news/pl-4789?ref=share', authValue({}));
    expect(screen.getByText('login screen')).toBeInTheDocument();
    expect(screen.queryByText('article screen')).not.toBeInTheDocument();
    expect(sessionStorage.getItem(REDIRECT_KEY)).toBe('/news/pl-4789?ref=share');
  });

  it('renders the protected screen for an authenticated user', () => {
    renderAt(
      '/feed',
      authValue({
        token: 't',
        isAuthenticated: true,
        user: {
          userId: 1,
          name: 'Maria',
          email: 'maria@x.com',
          isAdmin: false,
          isActive: true,
          roles: [],
          createdAt: '',
          updatedAt: '',
        },
      }),
    );
    expect(screen.getByText('feed screen')).toBeInTheDocument();
  });

  it('shows the loader (no redirect) while the session is being checked', () => {
    renderAt('/feed', authValue({ token: 't', isLoading: true, loading: true }));
    expect(screen.queryByText('login screen')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});

describe('consumeRedirect', () => {
  it('returns the saved in-app route once', () => {
    sessionStorage.setItem(REDIRECT_KEY, '/explore?tag=tilapia');
    expect(consumeRedirect()).toBe('/explore?tag=tilapia');
    expect(consumeRedirect()).toBe('/welcome');
  });

  it('ignores external or protocol-relative targets', () => {
    sessionStorage.setItem(REDIRECT_KEY, '//evil.example');
    expect(consumeRedirect('/feed')).toBe('/feed');
    sessionStorage.setItem(REDIRECT_KEY, 'https://evil.example');
    expect(consumeRedirect('/feed')).toBe('/feed');
  });
});
