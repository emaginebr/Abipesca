import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Newspaper } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/Button';
import { Eyebrow } from '../components/Eyebrow';
import { Logo } from '../components/Logo';
import { useNews } from '../hooks/useNews';
import { currentLanguage } from '../i18n';
import { asset } from '../utils/assets';
import { firstName, formatToday } from '../utils/format';

/**
 * Welcome after login (prototype `ScreenWelcome`): real user name and the real number of published
 * news (totalCount of GET /news). The prototype's fake BI/alerts/reports counters are not shown.
 */
export const WelcomePage = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getTotalCount } = useNews();
  const [total, setTotal] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getTotalCount()
      .then((count) => {
        if (!cancelled) setTotal(count);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [getTotalCount]);

  const lang = i18n.language === 'en' ? 'en' : currentLanguage();
  const name = firstName(user?.name) || user?.name || '';

  return (
    <div className="flex min-h-[100dvh] flex-col bg-conecta-bege">
      <header className="flex items-center justify-between px-7 pb-0 pt-[max(20px,env(safe-area-inset-top))]">
        <Logo className="h-[30px]" />
        <Link
          to="/feed"
          replace
          className="inline-flex min-h-[44px] items-center rounded-full px-3 text-[14px] font-medium text-conecta-cinza-texto hover:text-conecta-marinho"
        >
          {t('welcome.skip')}
        </Link>
      </header>

      <main className="flex flex-1 flex-col px-7 pb-[calc(24px+env(safe-area-inset-bottom))] pt-5">
        <Eyebrow>{formatToday(lang)}</Eyebrow>
        <h1 className="mb-0 mt-2 text-[34px] font-bold leading-[1.05] tracking-conecta-display text-conecta-marinho">
          {t('welcome.helloLead')} <span className="text-conecta-verde-texto">{name}.</span>
        </h1>
        <div aria-hidden="true" className="mt-3.5 h-1 w-12 rounded-full bg-conecta-amarelo" />
        <p className="mb-0 mt-3.5 text-[15px] leading-normal text-conecta-marinho/80">{t('welcome.sub')}</p>

        <div className="-mx-3 mb-3 mt-[18px] flex h-[200px] items-center justify-center rounded-conecta-xl bg-[#F7F6F0]">
          <img
            src={asset('illustrations/illust-tuna-school.webp')}
            alt=""
            aria-hidden="true"
            className="h-auto max-h-[180px] w-[280px] object-contain"
          />
        </div>

        <Link
          to="/feed"
          replace
          className="mt-1 flex min-h-[64px] items-center gap-3.5 rounded-conecta-card border border-conecta-marinho/[0.04] bg-white px-3.5 py-3 shadow-conecta-1"
        >
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-conecta-sm bg-conecta-verde/10">
            <Newspaper className="size-5 text-conecta-verde-texto" strokeWidth={1.8} />
          </span>
          {failed ? (
            <span className="flex-1 text-[14px] font-medium text-conecta-cinza-texto">{t('welcome.newsCountUnavailable')}</span>
          ) : (
            <>
              <span
                aria-live="polite"
                className="min-w-[2ch] font-conecta-display text-[22px] font-bold tabular-nums tracking-conecta-display text-conecta-marinho"
              >
                {total === null ? (
                  <span className="inline-block h-6 w-8 animate-pulse rounded bg-conecta-cinza-claro align-middle" />
                ) : (
                  total
                )}
              </span>
              <span className="flex-1 text-[14px] font-medium text-conecta-cinza-texto">
                {t('welcome.newsCount', { count: total ?? 0 })}
              </span>
            </>
          )}
          <ChevronRight aria-hidden="true" className="size-4 text-conecta-cinza-60" />
        </Link>

        <div className="flex-1" />
        <Button
          size="lg"
          full
          className="mt-6"
          onClick={() => navigate('/feed', { replace: true })}
          iconRight={<ChevronRight aria-hidden="true" className="size-4" />}
        >
          {t('welcome.start')}
        </Button>
      </main>
    </div>
  );
};

export default WelcomePage;
