import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, Search, User } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface Tab {
  to: string;
  labelKey: string;
  Icon: LucideIcon;
}

/** Only News, Explore and Profile (BI and Alerts of the prototype are out of scope) */
const TABS: Tab[] = [
  { to: '/feed', labelKey: 'nav.feed', Icon: Home },
  { to: '/explore', labelKey: 'nav.explore', Icon: Search },
  { to: '/profile', labelKey: 'nav.profile', Icon: User },
];

/** Floating bottom tab bar (prototype `BottomTab`) */
export const BottomNav = () => {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t('nav.label')}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]"
    >
      <ul className="pointer-events-auto m-0 flex w-full max-w-conecta-column list-none gap-1 rounded-[26px] border border-conecta-marinho/[0.06] bg-white p-1.5 shadow-conecta-3">
        {TABS.map(({ to, labelKey, Icon }) => (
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
                  <Icon aria-hidden="true" className="size-5" strokeWidth={isActive ? 2.2 : 1.7} />
                  <span>{t(labelKey)}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default BottomNav;
