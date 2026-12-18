import { useContext, useId } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import AppUpdateContext from '../../Contexts/AppUpdateContext';
import { Button } from '../Button';

/**
 * "Nova versão disponível · Atualizar · Agora não". Not modal and never moves focus: the live region
 * is always mounted and only its content changes. While updating, only "Agora não" goes away.
 * Renders nothing outside AppUpdateProvider.
 */
export const UpdatePrompt = ({ aboveTabBar = false }: { aboveTabBar?: boolean }) => {
  const { t } = useTranslation();
  const appUpdate = useContext(AppUpdateContext);
  const textId = useId();
  const visible = appUpdate !== undefined && (appUpdate.needRefresh || appUpdate.updating);

  if (!appUpdate) return null;
  const { updating, update, dismiss } = appUpdate;

  const runUpdate = async () => {
    const ok = await update();
    if (!ok) toast.error(t('pwa.update.failed'));
  };

  return (
    <div role="status" aria-live="polite" aria-labelledby={visible ? textId : undefined}>
      {visible ? (
        <div
          className={`fixed inset-x-3 z-40 mx-auto flex max-w-[400px] flex-col gap-2 rounded-conecta-lg border border-conecta-marinho/[0.06] bg-white p-3.5 shadow-conecta-3 ${
            aboveTabBar
              ? 'bottom-[calc(max(12px,env(safe-area-inset-bottom))+84px)]'
              : 'bottom-[calc(env(safe-area-inset-bottom)+12px)]'
          }`}
        >
          <p id={textId} className="m-0 flex items-center gap-2.5 font-conecta-display text-[15px] font-semibold text-conecta-marinho">
            <RefreshCw aria-hidden="true" className="size-5 shrink-0 text-conecta-verde-texto" />
            {t('pwa.update.available')}
          </p>
          <div className="flex justify-end gap-2">
            {!updating ? (
              <Button variant="ghost" size="sm" onClick={dismiss}>
                {t('pwa.update.notNow')}
              </Button>
            ) : null}
            <Button size="sm" loading={updating} loadingText={t('pwa.update.updating')} onClick={() => void runUpdate()}>
              {t('pwa.update.update')}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default UpdatePrompt;
