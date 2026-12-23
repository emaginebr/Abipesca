export const APP_NAME = 'Abipesca Admin';
export const APP_DESCRIPTION = 'Sistema administrativo unificado';

export const ROUTES = {
  // Geral
  HOME: '/',
  LOGIN: '/login',

  // Auth
  /** Legacy self-signup path: only redirects to the login (spec 016). */
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  DASHBOARD: '/dashboard',
  PROFILE: '/profile',
  CHANGE_PASSWORD: '/change-password',
  SEARCH_USERS: '/users',
  USER_NEW: '/users/new',
  ROLES: '/roles',
  USER_EDIT: '/user-edit',

  // News (own backend /news module)
  ARTICLES: '/articles',
  ARTICLES_NEW: '/articles/new',
  ARTICLES_EDIT: (id: string) => `/articles/${id}`,
  CATEGORIES: '/categories',
  TAGS: '/tags',

  // Alerts for members (own backend /news/alerts)
  ALERTS: '/alerts',
  ALERTS_NEW: '/alerts/new',
  ALERTS_EDIT: (id: string) => `/alerts/${id}`,

} as const;

/** Role slug that grants access to the news module (admins always pass). */
export const NEWS_EDITOR_ROLE = 'editor';

export const EXTERNAL_LINKS = {
  TERMS: '/terms',
  PRIVACY: '/privacy',
  DOCS: 'https://github.com/emaginebr',
} as const;
