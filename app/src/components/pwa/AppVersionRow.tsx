import { useContext } from 'react';
import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AppUpdateContext from '../../Contexts/AppUpdateContext';
import { APP_VERSION_LABEL } from '../../utils/appVersion';

/** "Versão vX.Y.Z" row of the profile, with "Atualizar agora" when a new version is waiting */
export const AppVersionRow = () => {
  const { t } = useTranslation();
  const appUpdate = useContext(AppUpdateContext);
  const hasUpdate = appUpdate?.needRefresh === true;

  return (
    <div className="flex min-h-[64px] items-center gap-3 px-4 py-3">
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-conecta-sm bg-conecta-azul/10">
        <Info className="size-[18px] text-conecta-azul" strokeWidth={1.8} />
      </span>
      <span className="flex-1 font-conecta-display text-[14px] font-semibold tracking-[-0.01em] text-conecta-marinho">
        {t('pwa.version.label')}
      </span>
      <span className="flex items-center gap-2">
        <span className="text-[13px] tabular-nums text-conecta-cinza-texto">{APP_VERSION_LABEL}</span>
        {hasUpdate ? (
          <button
            type="button"
            className="min-h-[44px] px-1 text-[13px] font-semibold text-conecta-verde-texto underline underline-offset-2"
            disabled={appUpdate.updating}
            onClick={() => void appUpdate.update()}
          >
            {t('pwa.version.updateAvailable')}
          </button>
        ) : null}
      </span>
    </div>
  );
};

export default AppVersionRow;
