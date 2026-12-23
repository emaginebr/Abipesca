import { useContext, useId } from 'react';
import { Download, Share } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AppUpdateContext from '../../Contexts/AppUpdateContext';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import { Button } from '../Button';

/**
 * "Instale o app ABIPESCA Conecta" floating card (same pattern as UpdatePrompt). Mode `prompt` opens the
 * browser's install dialog; mode `ios` explains "Compartilhar → Adicionar à Tela de Início". Not modal and
 * never moves focus. Stays hidden while the update notice is on screen so the cards never overlap.
 */
export const InstallPrompt = ({ aboveTabBar = false }: { aboveTabBar?: boolean }) => {
  const { t } = useTranslation();
  const appUpdate = useContext(AppUpdateContext);
  const { mode, install, dismiss } = useInstallPrompt();
  const titleId = useId();
  const bodyId = useId();
  const updateVisible = appUpdate !== undefined && (appUpdate.needRefresh || appUpdate.updating);
  const visible = mode !== null && !updateVisible;
  const Icon = mode === 'ios' ? Share : Download;

  return (
    <div role="status" aria-live="polite">
      {visible ? (
        <section
          aria-labelledby={titleId}
          aria-describedby={bodyId}
          className={`fixed inset-x-3 z-40 mx-auto flex max-w-[400px] flex-col gap-2 rounded-conecta-lg border border-conecta-marinho/[0.06] bg-white p-3.5 shadow-conecta-3 ${
            aboveTabBar
              ? 'bottom-[calc(max(12px,env(safe-area-inset-bottom))+84px)]'
              : 'bottom-[calc(env(safe-area-inset-bottom)+12px)]'
          }`}
        >
          <h2 id={titleId} className="m-0 flex items-center gap-2.5 font-conecta-display text-[15px] font-semibold text-conecta-marinho">
            <Icon aria-hidden="true" className="size-5 shrink-0 text-conecta-verde-texto" />
            {t('pwa.install.title')}
          </h2>
          <p id={bodyId} className="m-0 text-[14px] leading-snug text-conecta-marinho/80">
            {mode === 'ios' ? t('pwa.install.iosBody') : t('pwa.install.body')}
          </p>
          <div className="flex justify-end gap-2">
            {mode === 'prompt' ? (
              <>
                <Button variant="ghost" size="sm" onClick={dismiss}>
                  {t('pwa.install.notNow')}
                </Button>
                <Button size="sm" icon={<Download aria-hidden="true" className="size-4" />} onClick={() => void install()}>
                  {t('pwa.install.install')}
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="sm" onClick={dismiss}>
                {t('pwa.install.gotIt')}
              </Button>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
};

export default InstallPrompt;
