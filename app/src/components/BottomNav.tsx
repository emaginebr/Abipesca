import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bell, Home, Search, User } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useContext } from 'react';
import AlertsContext from '../Contexts/AlertsContext';

interface NavItem {
  to: string;
  labelKey: 'nav.feed' | 'nav.explore' | 'nav.alerts' | 'nav.profile';
  Icon: LucideIcon;
  badge?: boolean;
}

const ITEMS: NavItem[] = [
  { to: '/feed', labelKey: 'nav.feed', Icon: Home },
  { to: '/explore', labelKey: 'nav.explore', Icon: Search },
  { to: '/alerts', labelKey: 'nav.alerts', Icon: Bell, badge: true },
  { to: '/profile', labelKey: 'nav.profile', Icon: User },
];

/** Badge text: 1..9, then "9+" */
export const badgeLabel = (count: number): string => (count > 9 ? '9+' : String(count));

/** Floating bottom tab bar of the prototype (Início · Explorar · Alertas · Perfil) */
export const BottomNav = () => {
  const { t } = useTranslation();
  // Optional: outside the AlertsProvider (isolated tests) the badge simply does not show
  const unreadCount = useContext(AlertsContext)?.unreadCount ?? 0;

  return (
    <nav
      aria-label={t('nav.label')}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]"
    >
      <ul className="pointer-events-auto m-0 flex w-full max-w-conecta-column list-none gap-1 rounded-[26px] border border-conecta-marinho/[0.06] bg-white p-1.5 shadow-conecta-3">
        {ITEMS.map(({ to, labelKey, Icon, badge }) => {
          const showBadge = badge === true && unreadCount > 0;
          return (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-[20px] font-conecta-display text-[12px] font-semibold transition-colors duration-150 ${
                    isActive ? 'bg-conecta-mint text-conecta-verde-texto' : 'text-conecta-cinza-texto hover:text-conecta-marinho'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="relative">
                      <Icon aria-hidden="true" className="size-5" strokeWidth={isActive ? 2.2 : 1.7} />
                      {showBadge ? (
                        <span
                          aria-hidden="true"
                          data-testid="alerts-badge"
                          className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-conecta-danger px-1 font-conecta-display text-[10px] font-bold leading-none text-white"
                        >
                          {badgeLabel(unreadCount)}
                        </span>
                      ) : null}
                    </span>
                    <span>{t(labelKey)}</span>
                    {showBadge ? <span className="sr-only">{t('alerts.unreadBadge', { count: unreadCount })}</span> : null}
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default BottomNav;
