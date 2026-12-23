import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bell } from 'lucide-react';
import AlertsContext from '../Contexts/AlertsContext';
import { useAuth } from '../hooks/useAuth';
import { initials } from '../utils/format';
import { LangToggle } from './LangToggle';
import { Logo } from './Logo';

/**
 * Top bar of the tabbed screens (prototype `FeedHeader`): logo, PT/EN, the alerts bell (opens the
 * Alerts tab, yellow dot when there are unread alerts — specs/014-alert-categories FR-015) and the
 * avatar that opens the profile.
 */
export const AppHeader = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const name = user?.name ?? '';
  // Optional: outside the AlertsProvider (isolated tests) the dot simply does not show
  const unreadCount = useContext(AlertsContext)?.unreadCount ?? 0;
  const hasUnread = unreadCount > 0;

  return (
    <header className="flex items-center justify-between px-[18px] pb-3.5 pt-[max(12px,env(safe-area-inset-top))]">
      <Link to="/feed" className="rounded-conecta-sm" aria-label={t('nav.feed')}>
        <Logo className="h-8" />
      </Link>
      <div className="flex items-center gap-2.5">
        <LangToggle />
        <Link
          to="/alerts"
          aria-label={hasUnread ? t('alerts.bellLabelUnread', { count: unreadCount }) : t('alerts.bellLabel')}
          className="relative flex size-11 items-center justify-center rounded-full border border-conecta-marinho/[0.08] bg-white text-conecta-marinho transition duration-150 ease-conecta active:scale-95"
        >
          <Bell aria-hidden="true" className="size-5" strokeWidth={1.7} />
          {hasUnread ? (
            <span
              aria-hidden="true"
              data-testid="header-alerts-dot"
              className="absolute right-[11px] top-[11px] size-2 rounded-full border-[1.5px] border-white bg-conecta-amarelo"
            />
          ) : null}
        </Link>
        <Link
          to="/profile"
          aria-label={t('profile.avatarLabel', { name: name || t('profile.title') })}
          className="flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-conecta-verde to-conecta-azul font-conecta-display text-[14px] font-bold text-white shadow-conecta-1"
        >
          <span aria-hidden="true">{initials(name)}</span>
        </Link>
      </div>
    </header>
  );
};

export default AppHeader;
