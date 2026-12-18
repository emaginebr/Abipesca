import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { Logo } from '../components/Logo';
import { WaveDecoration } from '../components/WaveDecoration';

/** Opening screen (prototype `ScreenSplash`): tap to continue to the login, or to the feed with a session */
export const SplashPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    buttonRef.current?.focus();
  }, []);

  const proceed = () => {
    if (isLoading) return;
    navigate(isAuthenticated ? '/feed' : '/login');
  };

  return (
    // The whole surface is tappable, like the prototype; the button below is the accessible target
    <div
      onClick={proceed}
      className="relative flex min-h-[100dvh] cursor-pointer flex-col overflow-hidden bg-[linear-gradient(165deg,#007A63_0%,#009E7F_55%,#00B790_100%)] text-white"
    >
      <div aria-hidden="true" className="absolute inset-x-0 top-[12%] opacity-70">
        <WaveDecoration position="top" height={120} dark />
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-[14%] opacity-50">
        <WaveDecoration position="bottom" height={120} dark />
      </div>

      <main className="relative z-[2] flex flex-1 flex-col items-center justify-center px-9 pt-[env(safe-area-inset-top)]">
        <Logo negative className="h-auto w-[230px] drop-shadow-[0_10px_30px_rgba(0,0,0,0.12)]" />
        <p className="m-0 mt-14 font-conecta-display text-[12px] font-semibold uppercase tracking-[0.18em] text-conecta-verde-claro">
          {t('app.name')}
        </p>
        <h1 className="m-0 mt-3 max-w-[18ch] text-balance text-center text-[24px] font-bold leading-[1.2] tracking-conecta-display text-white">
          {t('app.taglineLead')} <span className="text-conecta-amarelo">{t('app.taglineAccent')}</span> {t('app.taglineTail')}
        </h1>
      </main>

      <div className="relative z-[2] flex flex-col items-center gap-[18px] px-9 pb-[calc(56px+env(safe-area-inset-bottom))]">
        <div aria-hidden="true" className="h-1 w-40 overflow-hidden rounded-full bg-white/20">
          <div className="h-full w-[22%] animate-conecta-load rounded-full bg-conecta-amarelo" />
        </div>
        <button
          ref={buttonRef}
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            proceed();
          }}
          aria-busy={isLoading || undefined}
          className="min-h-[48px] rounded-full px-6 font-conecta-body text-[14px] font-medium uppercase tracking-[0.05em] text-white/85 transition-colors hover:text-white focus-visible:outline-white"
        >
          {t('splash.tapToContinue')}
        </button>
      </div>
    </div>
  );
};

export default SplashPage;
