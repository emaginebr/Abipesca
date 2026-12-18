import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en';
import pt from './pt';

/** Namespace of the Conecta app (separate from the backoffice's `admin` namespace/instance) */
export const CONECTA_NAMESPACE = 'conecta';
/** localStorage key of the chosen language */
export const LANG_STORAGE_KEY = 'conecta_lang';

export type AppLanguage = 'pt' | 'en';
export const SUPPORTED_LANGUAGES: readonly AppLanguage[] = ['pt', 'en'];

const isLanguage = (value: string | null): value is AppLanguage => value === 'pt' || value === 'en';

/** Stored language or, the first time, the browser language (pt by default) */
export const readStoredLanguage = (): AppLanguage => {
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (isLanguage(stored)) return stored;
  } catch {
    // storage unavailable
  }
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en')) return 'en';
  return 'pt';
};

const i18n = i18next.createInstance();

i18n.use(initReactI18next).init({
  resources: {
    pt: { [CONECTA_NAMESPACE]: pt },
    en: { [CONECTA_NAMESPACE]: en },
  },
  lng: readStoredLanguage(),
  fallbackLng: 'pt',
  defaultNS: CONECTA_NAMESPACE,
  ns: [CONECTA_NAMESPACE],
  interpolation: { escapeValue: false },
  initImmediate: false,
});

const applyDocumentLanguage = (lang: string): void => {
  if (typeof document !== 'undefined') document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
};

applyDocumentLanguage(i18n.language);
i18n.on('languageChanged', applyDocumentLanguage);

/** Changes the language of the whole app and persists it in `conecta_lang` */
export const setAppLanguage = async (lang: AppLanguage): Promise<void> => {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // storage unavailable: the change still applies to this session
  }
  await i18n.changeLanguage(lang);
};

/** Current language as AppLanguage */
export const currentLanguage = (): AppLanguage => (i18n.language === 'en' ? 'en' : 'pt');

export default i18n;
