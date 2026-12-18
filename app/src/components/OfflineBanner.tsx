import { useTranslation } from 'react-i18next';
import { WifiOff } from 'lucide-react';
import { formatDate } from '../utils/format';
import { currentLanguage } from '../i18n';

/** Shown while the screen is serving cached content (no connection) */
export const OfflineBanner = ({ savedAt = null, className = '' }: { savedAt?: string | null; className?: string }) => {
  const { t } = useTranslation();
  const date = savedAt ? formatDate(savedAt, currentLanguage()) : '';
  return (
    <div
      role="status"
      className={`mx-[18px] flex items-center gap-2.5 rounded-conecta-md border border-conecta-amarelo/50 bg-conecta-amarelo-fundo px-3.5 py-2.5 text-[13px] font-medium text-conecta-marinho ${className}`}
    >
      <WifiOff aria-hidden="true" className="size-4 shrink-0 text-conecta-marinho" />
      <span>{date ? t('offline.bannerSavedAt', { date }) : t('offline.banner')}</span>
    </div>
  );
};

export default OfflineBanner;
