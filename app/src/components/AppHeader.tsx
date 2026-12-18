import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { initials } from '../utils/format';
import { LangToggle } from './LangToggle';
import { Logo } from './Logo';

/**
 * Top bar of the tabbed screens (prototype `FeedHeader`): logo, PT/EN and the avatar that opens the
 * profile. The alerts bell of the prototype is not part of this app.
 */
export const AppHeader = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const name = user?.name ?? '';

  return (
    <header className="flex items-center justify-between px-[18px] pb-3.5 pt-[max(12px,env(safe-area-inset-top))]">
      <Link to="/feed" className="rounded-conecta-sm" aria-label={t('nav.feed')}>
        <Logo className="h-8" />
      </Link>
      <div className="flex items-center gap-2.5">
        <LangToggle />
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
