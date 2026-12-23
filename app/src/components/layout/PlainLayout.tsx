import { Outlet } from 'react-router-dom';
import { UpdatePrompt } from '../pwa/UpdatePrompt';

/** Shell without tab bar (splash, login, forgot password, welcome, article, change password) */
export const PlainLayout = () => (
  <div className="min-h-[100dvh] bg-conecta-bege-escuro">
    <div className="relative mx-auto min-h-[100dvh] w-full max-w-conecta-column bg-conecta-bege sm:shadow-conecta-2">
      <Outlet />
    </div>
    <UpdatePrompt />
  </div>
);

export default PlainLayout;
