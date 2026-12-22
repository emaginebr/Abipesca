import { BrowserRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import { Toaster } from 'sonner';
import { AppUpdateProvider } from './Contexts/AppUpdateContext';
import { ConectaAuthProvider } from './Contexts/ConectaAuthProvider';
import { NewsProvider } from './Contexts/NewsContext';
import { AlertsProvider } from './Contexts/AlertsContext';
import i18n from './i18n';
import { AppRoutes } from './routes';

/** Router basename: Vite base without the trailing slash ("/app") */
const BASENAME = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/';

/**
 * ABIPESCA Conecta. AppUpdateProvider sits above the router (single SW registration);
 * auth uses the app's own AuthProvider; the session is shared with the backoffice through the
 * `abipesca_token` localStorage key.
 */
export const App = () => (
  <I18nextProvider i18n={i18n}>
    <AppUpdateProvider>
      <ConectaAuthProvider>
        <NewsProvider>
          <AlertsProvider>
            <BrowserRouter basename={BASENAME}>
              <AppRoutes />
            </BrowserRouter>
          </AlertsProvider>
        </NewsProvider>
      </ConectaAuthProvider>
      <Toaster
        position="top-center"
        richColors
        closeButton
        toastOptions={{ style: { fontFamily: 'Inter, system-ui, sans-serif', borderRadius: 14 } }}
      />
    </AppUpdateProvider>
  </I18nextProvider>
);

export default App;
