import { useTranslation } from 'react-i18next';
import { Logo } from '../Logo';

/** Full-screen green loader (same look as the splash) while the session is checked */
export const SplashLoader = () => {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-label={t('splash.loadingLabel')}
      className="flex min-h-[100dvh] flex-col items-center justify-center gap-8 bg-gradient-to-b from-conecta-verde-escuro via-conecta-verde to-[#00B790]"
    >
      <Logo negative className="h-auto w-[180px] drop-shadow-[0_8px_24px_rgba(0,0,0,0.12)]" />
      <div aria-hidden="true" className="h-1 w-32 overflow-hidden rounded-full bg-white/20">
        <div className="h-full w-[45%] animate-conecta-load rounded-full bg-conecta-amarelo" />
      </div>
    </div>
  );
};

export default SplashLoader;
