import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogOut, User, KeyRound, ChevronDown } from 'lucide-react';
import { ROUTES } from '../lib/constants';
import { ADMIN_NAMESPACE } from '../i18n';
import { cn } from '../lib/utils';

const itemClass =
  'flex w-full items-center gap-3 min-h-11 px-3 rounded-md text-base text-popover-foreground ' +
  'hover:bg-accent-soft hover:text-primary focus-visible:bg-accent-soft focus-visible:text-primary transition-colors';

export function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const focusItem = (index: number) => {
    const nodes = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
    if (!nodes || nodes.length === 0) return;
    nodes[(index + nodes.length) % nodes.length]?.focus();
  };

  const handleButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      window.requestAnimationFrame(() => focusItem(0));
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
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
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  const handleLogout = () => {
    setOpen(false);
    logout();
    navigate(ROUTES.LOGIN);
  };

  if (!user) return null;

  const initial = user.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase();

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        onKeyDown={handleButtonKeyDown}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-label={user.name || user.email}
        className="flex min-h-11 items-center gap-3 rounded-md px-1.5 py-1 transition-colors hover:bg-accent-soft"
      >
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-navy text-base font-semibold text-white ring-2 ring-accent ring-offset-2 ring-offset-card"
          aria-hidden="true"
        >
          {initial}
        </span>
        <span className="hidden max-w-[12rem] truncate text-base font-medium text-foreground md:block">
          {user.name || user.email}
        </span>
        <ChevronDown
          className={cn('hidden h-4 w-4 text-muted-foreground transition-transform md:block', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 z-50 mt-2 w-64 rounded-lg border border-border bg-popover p-1.5 shadow-brand-2"
        >
          <div className="mb-1 border-b border-border px-3 pb-3 pt-2">
            <p className="break-words text-base font-semibold text-popover-foreground">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground" title={user.email}>
              {user.email}
            </p>
          </div>

          <Link to={ROUTES.PROFILE} role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <User className="h-5 w-5" aria-hidden="true" />
            {t('userMenu.profile')}
          </Link>
          <Link to={ROUTES.CHANGE_PASSWORD} role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <KeyRound className="h-5 w-5" aria-hidden="true" />
            {t('userMenu.changePassword')}
          </Link>

          <div className="mt-1 border-t border-border pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className={cn(itemClass, 'text-destructive hover:bg-destructive/10 hover:text-destructive focus-visible:bg-destructive/10 focus-visible:text-destructive')}
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
              {t('userMenu.logout')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
