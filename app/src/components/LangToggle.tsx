import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, setAppLanguage } from '../i18n';

/** PT/EN segmented toggle (prototype `LangToggle`); the choice is saved in `conecta_lang` */
export const LangToggle = ({ className = '' }: { className?: string }) => {
  const { t, i18n } = useTranslation();
  // useTranslation re-renders on languageChanged, so i18n.language is always current
  const lang = i18n.language === 'en' ? 'en' : 'pt';

  return (
    <div
      role="group"
      aria-label={t('lang.label')}
      className={`flex h-[36px] items-center rounded-full border border-conecta-marinho/[0.08] bg-white p-[3px] font-conecta-display text-[12px] font-semibold tracking-[0.06em] ${className}`}
    >
      {SUPPORTED_LANGUAGES.map((l) => {
        const active = lang === l;
        return (
          <button
            key={l}
            type="button"
            lang={l === 'en' ? 'en' : 'pt-BR'}
            aria-pressed={active}
            aria-label={t(`lang.${l}`)}
            onClick={() => void setAppLanguage(l)}
            className={`conecta-hit h-full rounded-full px-3 transition-colors duration-150 ${
              active ? 'bg-conecta-marinho text-white' : 'text-conecta-cinza-texto hover:text-conecta-marinho'
            }`}
          >
            {l.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
};

export default LangToggle;
