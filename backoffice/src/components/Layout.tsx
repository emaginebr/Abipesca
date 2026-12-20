import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ADMIN_NAMESPACE } from '../i18n';
import { Navbar } from './Navbar';

export function Layout() {
  const { t } = useTranslation(ADMIN_NAMESPACE);
  return (
    <div className="min-h-screen bg-background text-foreground transition-colors">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-base focus:font-semibold focus:text-primary-foreground focus:shadow-brand-3"
      >
        {t('layout.skipToContent')}
      </a>
      <Navbar />
      <main id="conteudo" tabIndex={-1} className="container min-w-0 py-6 focus:outline-none md:py-10">
        <Outlet />
      </main>
    </div>
  );
}
