import { useState, useRef, useEffect, useId, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { NEWS_EDITOR_ROLE, ROUTES } from '../lib/constants';
import { ADMIN_NAMESPACE } from '../i18n';
import { cn } from '../lib/utils';
import { UserMenu } from './UserMenu';
import { LanguageSelector } from './LanguageSelector';
import { buttonVariants } from './ui/Button';
import {
  LayoutDashboard,
  Newspaper,
  Tag,
  FolderOpen,
  ChevronDown,
  Users,
  UserPlus,
  FileText,
  Search,
  ShieldCheck,
  BellRing,
  Menu,
  X,
} from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  /** Only the exact path marks the item as current (e.g. /users must not match /users/new). */
  exact?: boolean;
}

const NEWS_PATHS = [ROUTES.ARTICLES, ROUTES.CATEGORIES, ROUTES.TAGS];
const USER_PATHS = [ROUTES.SEARCH_USERS, ROUTES.USER_NEW, ROUTES.ROLES, ROUTES.USER_EDIT];

function matchesPath(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

function isItemCurrent(pathname: string, item: NavItem): boolean {
  return item.exact ? pathname === item.to : matchesPath(pathname, item.to);
}

const linkBaseClass =
  'relative inline-flex items-center gap-2 min-h-11 px-3 lg:px-4 rounded-md text-base font-medium ' +
  'text-foreground/80 hover:text-primary hover:bg-accent-soft transition-colors';

const activeLinkClass =
  'text-primary after:absolute after:inset-x-3 after:-bottom-[15px] after:h-[3px] after:rounded-full after:bg-accent';

const dropdownItemClass =
  'flex items-center gap-3 min-h-11 px-3 rounded-md text-base text-popover-foreground ' +
  'hover:bg-accent-soft hover:text-primary focus-visible:bg-accent-soft focus-visible:text-primary transition-colors';

interface NavDropdownProps {
  label: string;
  icon: ReactNode;
  items: NavItem[];
  active: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pathname: string;
}

/** Desktop dropdown: opens on click, closes on Esc / outside click, arrow keys move between items. */
function NavDropdown({ label, icon, items, active, open, onOpenChange, pathname }: NavDropdownProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onOpenChange(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, onOpenChange]);

  const focusItem = (index: number) => {
    const nodes = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
    if (!nodes || nodes.length === 0) return;
    const next = (index + nodes.length) % nodes.length;
    nodes[next]?.focus();
  };

  const handleButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      onOpenChange(true);
      window.requestAnimationFrame(() => focusItem(0));
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      onOpenChange(false);
    }
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const nodes = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const current = nodes.findIndex((node) => node === document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusItem(current + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusItem(current - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusItem(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusItem(nodes.length - 1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onOpenChange(false);
      buttonRef.current?.focus();
    } else if (event.key === 'Tab') {
      onOpenChange(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => onOpenChange(!open)}
        onKeyDown={handleButtonKeyDown}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        className={cn(linkBaseClass, active && activeLinkClass)}
      >
        <span className="[&_svg]:h-5 [&_svg]:w-5" aria-hidden="true">{icon}</span>
        {label}
        <ChevronDown
          className={cn('h-4 w-4 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={handleMenuKeyDown}
          className="absolute left-0 z-50 mt-2 w-60 rounded-lg border border-border bg-popover p-1.5 shadow-brand-2"
        >
          {items.map((item) => {
            const isCurrent = isItemCurrent(pathname, item);
            return (
              <Link
                key={item.to}
                to={item.to}
                role="menuitem"
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => onOpenChange(false)}
                className={cn(dropdownItemClass, isCurrent && 'bg-accent-soft text-primary font-medium')}
              >
                <span className="[&_svg]:h-5 [&_svg]:w-5" aria-hidden="true">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const { isAuthenticated, isAdmin, hasRole } = useAuth();
  const canEditNews = hasRole(NEWS_EDITOR_ROLE);
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { pathname } = useLocation();
  const [newsOpen, setNewsOpen] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobilePanelId = useId();

  const newsItems: NavItem[] = [
    { to: ROUTES.ARTICLES, label: t('navbar.articles'), icon: <FileText /> },
    { to: ROUTES.CATEGORIES, label: t('navbar.categories'), icon: <FolderOpen /> },
    { to: ROUTES.TAGS, label: t('navbar.tags'), icon: <Tag /> },
  ];

  const userItems: NavItem[] = [
    { to: ROUTES.SEARCH_USERS, label: t('navbar.searchUsers'), icon: <Search />, exact: true },
    { to: ROUTES.USER_NEW, label: t('navbar.newUser'), icon: <UserPlus /> },
    { to: ROUTES.ROLES, label: t('navbar.roles'), icon: <ShieldCheck /> },
  ];

  const dashboardActive = matchesPath(pathname, ROUTES.DASHBOARD);
  const newsActive = NEWS_PATHS.some((p) => matchesPath(pathname, p));
  const usersActive = USER_PATHS.some((p) => matchesPath(pathname, p));
  const alertsActive = matchesPath(pathname, ROUTES.ALERTS);

  const handleNewsOpen = (open: boolean) => {
    setNewsOpen(open);
    if (open) setUsersOpen(false);
  };

  const handleUsersOpen = (open: boolean) => {
    setUsersOpen(open);
    if (open) setNewsOpen(false);
  };

  const closeMobile = () => setMobileOpen(false);

  const mobileLinkClass = (active: boolean) =>
    cn(
      'flex items-center gap-3 min-h-12 px-3 rounded-md text-lg font-medium text-foreground/85',
      'hover:bg-accent-soft hover:text-primary transition-colors [&_svg]:h-5 [&_svg]:w-5',
      active && 'bg-accent-soft text-primary'
    );

  return (
    <nav className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur" aria-label={t('navbar.mainNavigation')}>
      <div
        className="h-1 bg-gradient-to-r from-brand-teal-logo via-brand-teal-logo to-brand-gold"
        aria-hidden="true"
      />
      <div className="container">
        <div className="flex h-[72px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center">
            <Link
              to={ROUTES.HOME}
              className="mr-2 flex shrink-0 items-center rounded-md border-r border-border pr-4 sm:pr-6"
            >
              <img src="/backoffice/abipesca-logo.png" alt="Abipesca" className="h-11 w-auto" />
            </Link>

            {isAuthenticated && (
              <div className="hidden items-center gap-1 lg:flex">
                <Link
                  to={ROUTES.DASHBOARD}
                  aria-current={dashboardActive ? 'page' : undefined}
                  className={cn(linkBaseClass, dashboardActive && activeLinkClass)}
                >
                  <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                  {t('navbar.dashboard')}
                </Link>

                {/* News Dropdown (role "editor" or admin) */}
                {canEditNews && (
                  <NavDropdown
                    label={t('navbar.news')}
                    icon={<Newspaper />}
                    items={newsItems}
                    active={newsActive}
                    open={newsOpen}
                    onOpenChange={handleNewsOpen}
                    pathname={pathname}
                  />
                )}

                {/* Alerts (role "editor" or admin) */}
                {canEditNews && (
                  <Link
                    to={ROUTES.ALERTS}
                    aria-current={alertsActive ? 'page' : undefined}
                    className={cn(linkBaseClass, alertsActive && activeLinkClass)}
                  >
                    <BellRing className="h-5 w-5" aria-hidden="true" />
                    {t('navbar.alerts')}
                  </Link>
                )}

                {/* Users Dropdown (Users + Roles) — admin only */}
                {isAdmin && (
                  <NavDropdown
                    label={t('navbar.users')}
                    icon={<Users />}
                    items={userItems}
                    active={usersActive}
                    open={usersOpen}
                    onOpenChange={handleUsersOpen}
                    pathname={pathname}
                  />
                )}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <LanguageSelector />
            {isAuthenticated ? (
              <UserMenu />
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link to={ROUTES.LOGIN} className={buttonVariants({ variant: 'primary' })}>
                  {t('navbar.login')}
                </Link>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls={mobilePanelId}
              aria-label={mobileOpen ? t('navbar.closeMenu') : t('navbar.openMenu')}
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'icon' }),
                'lg:hidden',
                !isAuthenticated && 'sm:hidden'
              )}
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div
          id={mobilePanelId}
          className={cn('border-t border-border bg-card lg:hidden', !isAuthenticated && 'sm:hidden')}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setMobileOpen(false);
          }}
        >
          <div className="container space-y-1 py-4">
            {isAuthenticated ? (
              <>
                <Link
                  to={ROUTES.DASHBOARD}
                  onClick={closeMobile}
                  aria-current={dashboardActive ? 'page' : undefined}
                  className={mobileLinkClass(dashboardActive)}
                >
                  <LayoutDashboard aria-hidden="true" />
                  {t('navbar.dashboard')}
                </Link>

                {canEditNews && (
                  <div className="pt-3">
                    <p className="px-3 pb-1 text-sm font-semibold text-muted-foreground">{t('navbar.news')}</p>
                    {newsItems.map((item) => {
                      const active = matchesPath(pathname, item.to);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={closeMobile}
                          aria-current={active ? 'page' : undefined}
                          className={mobileLinkClass(active)}
                        >
                          <span aria-hidden="true">{item.icon}</span>
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}

                {canEditNews && (
                  <div className="pt-3">
                    <Link
                      to={ROUTES.ALERTS}
                      onClick={closeMobile}
                      aria-current={alertsActive ? 'page' : undefined}
                      className={mobileLinkClass(alertsActive)}
                    >
                      <BellRing aria-hidden="true" />
                      {t('navbar.alerts')}
                    </Link>
                  </div>
                )}

                {isAdmin && (
                  <div className="pt-3">
                    <p className="px-3 pb-1 text-sm font-semibold text-muted-foreground">{t('navbar.users')}</p>
                    {userItems.map((item) => {
                      const active = isItemCurrent(pathname, item);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={closeMobile}
                          aria-current={active ? 'page' : undefined}
                          className={mobileLinkClass(active)}
                        >
                          <span aria-hidden="true">{item.icon}</span>
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <Link to={ROUTES.LOGIN} onClick={closeMobile} className={buttonVariants({ variant: 'primary', size: 'lg' })}>
                  {t('navbar.login')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
