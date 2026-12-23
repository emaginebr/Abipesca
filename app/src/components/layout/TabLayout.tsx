import { Outlet } from 'react-router-dom';
import { AppHeader } from '../AppHeader';
import { BottomNav } from '../BottomNav';
import { InstallPrompt } from '../pwa/InstallPrompt';
import { UpdatePrompt } from '../pwa/UpdatePrompt';

/**
 * Shell of the tabbed screens (Feed, Explore, Profile): header, content and the floating bottom
 * nav. Mobile-first; on desktop the column is centered with a comfortable max width.
 */
export const TabLayout = () => (
  <div className="min-h-[100dvh] bg-conecta-bege-escuro">
    <div className="mx-auto min-h-[100dvh] w-full max-w-conecta-column bg-conecta-bege sm:shadow-conecta-2">
      <AppHeader />
      <main id="conteudo" tabIndex={-1} className="pb-[calc(112px+env(safe-area-inset-bottom))] outline-none">
        <Outlet />
      </main>
    </div>
    <BottomNav />
    <UpdatePrompt aboveTabBar />
    <InstallPrompt aboveTabBar />
  </div>
);

export default TabLayout;
