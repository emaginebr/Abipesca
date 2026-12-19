import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { NEWS_EDITOR_ROLE, ROUTES } from '../lib/constants';
import { ADMIN_NAMESPACE } from '../i18n';
import { UserMenu } from './UserMenu';
import { LanguageSelector } from './LanguageSelector';
import {
  LayoutDashboard,
  Newspaper,
  Tag,
  FolderOpen,
  ChevronDown,
  Users,
  FileText,
  Search,
  ShieldCheck,
} from 'lucide-react';

export function Navbar() {
  const { isAuthenticated, isAdmin, hasRole } = useAuth();
  const canEditNews = hasRole(NEWS_EDITOR_ROLE);
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [newsOpen, setNewsOpen] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);
  const newsRef = useRef<HTMLDivElement>(null);
  const usersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (newsRef.current && !newsRef.current.contains(event.target as Node)) {
        setNewsOpen(false);
      }
      if (usersRef.current && !usersRef.current.contains(event.target as Node)) {
        setUsersOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const closeAll = () => {
    setNewsOpen(false);
   
    setUsersOpen(false);
  };

  const linkClass =
    'flex items-center gap-2 px-4 py-2 text-sm font-medium text-brand-navy/80 hover:text-brand-blue transition-colors';

  const dropdownItemClass =
    'flex items-center gap-2 px-4 py-2 text-sm text-brand-navy/80 hover:bg-brand-blue/5 hover:text-brand-blue transition-colors';

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-6">
            <Link to={ROUTES.HOME} className="flex items-center">
              <img
                src="/backoffice/abipesca-logo.png"
                alt="Abipesca"
                className="h-9 w-auto"
              />
            </Link>

            {isAuthenticated && (
              <>
                <Link to={ROUTES.DASHBOARD} className={linkClass}>
                  <LayoutDashboard className="w-4 h-4" />
                  {t('navbar.dashboard')}
                </Link>

                {/* News Dropdown (role "editor" or admin) */}
                {canEditNews && (
                <div ref={newsRef} className="relative">
                  <button
                    onClick={() => { setNewsOpen(!newsOpen); setUsersOpen(false); }}
                    className={linkClass}
                  >
                    <Newspaper className="w-4 h-4" />
                    {t('navbar.news')}
                    <ChevronDown className={`w-3 h-3 transition-transform ${newsOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {newsOpen && (
                    <div className="absolute left-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                      <Link
                        to={ROUTES.ARTICLES}
                        onClick={closeAll}
                        className={`${dropdownItemClass} rounded-t-lg`}
                      >
                        <FileText className="w-4 h-4" />
                        {t('navbar.articles')}
                      </Link>
                      <Link
                        to={ROUTES.CATEGORIES}
                        onClick={closeAll}
                        className={dropdownItemClass}
                      >
                        <FolderOpen className="w-4 h-4" />
                        {t('navbar.categories')}
                      </Link>
                      <Link
                        to={ROUTES.TAGS}
                        onClick={closeAll}
                        className={`${dropdownItemClass} rounded-b-lg`}
                      >
                        <Tag className="w-4 h-4" />
                        {t('navbar.tags')}
                      </Link>
                    </div>
                  )}
                </div>
                )}

                {/* Users Dropdown (Users + Roles) — admin only */}
                {isAdmin && (
                <div ref={usersRef} className="relative">
                  <button
                    onClick={() => { setUsersOpen(!usersOpen); setNewsOpen(false); }}
                    className={linkClass}
                  >
                    <Users className="w-4 h-4" />
                    {t('navbar.users')}
                    <ChevronDown className={`w-3 h-3 transition-transform ${usersOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {usersOpen && (
                    <div className="absolute left-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                      <Link
                        to={ROUTES.SEARCH_USERS}
                        onClick={closeAll}
                        className={`${dropdownItemClass} rounded-t-lg`}
                      >
                        <Search className="w-4 h-4" />
                        {t('navbar.searchUsers')}
                      </Link>
                      <Link
                        to={ROUTES.ROLES}
                        onClick={closeAll}
                        className={`${dropdownItemClass} rounded-b-lg`}
                      >
                        <ShieldCheck className="w-4 h-4" />
                        {t('navbar.roles')}
                      </Link>
                    </div>
                  )}
                </div>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-4">
            <LanguageSelector />
            {isAuthenticated ? (
              <UserMenu />
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to={ROUTES.LOGIN}
                  className="px-4 py-2 text-sm font-medium text-brand-navy/80 hover:text-brand-blue transition-colors"
                >
                  {t('navbar.login')}
                </Link>
                <Link
                  to={ROUTES.REGISTER}
                  className="px-4 py-2 text-sm font-medium bg-brand-blue text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  {t('navbar.signUp')}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
