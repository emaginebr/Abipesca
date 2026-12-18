import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ChevronLeft, Share2 } from 'lucide-react';
import { ApiError } from '../Services/authService';
import { Button } from '../components/Button';
import { OfflineBanner } from '../components/OfflineBanner';
import { StateMessage } from '../components/StateMessage';
import { useNews } from '../hooks/useNews';
import { currentLanguage } from '../i18n';
import { isNetworkError } from '../Services/newsService';
import { ContentTypeEnum } from '../types/news';
import type { ArticleInfo } from '../types/news';
import { illustrationFor } from '../utils/assets';
import { formatDate, initials, readingMinutes } from '../utils/format';
import { markdownToHtml, sanitizeArticleHtml } from '../utils/sanitize';

type Status = 'loading' | 'ready' | 'notFound' | 'offlineMissing' | 'error';

/** Sanitized body of an article (HTML or Markdown) */
export const ArticleBody = ({ article }: { article: Pick<ArticleInfo, 'content' | 'contentType'> }) => {
  const html = useMemo(() => {
    const raw = article.contentType === ContentTypeEnum.Markdown ? markdownToHtml(article.content) : article.content;
    return sanitizeArticleHtml(raw);
  }, [article.content, article.contentType]);
  // Content is sanitized with DOMPurify (utils/sanitize.ts) before being injected
  return <div className="conecta-prose" data-testid="article-body" dangerouslySetInnerHTML={{ __html: html }} />;
};

/** Article by slug (prototype `ScreenNews`), with offline fallback */
export const ArticlePage = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { slug = '' } = useParams<{ slug: string }>();
  const { getArticle } = useNews();
  const [article, setArticle] = useState<ArticleInfo | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const result = await getArticle(slug);
      setArticle(result.data);
      setFromCache(result.fromCache);
      setSavedAt(result.savedAt);
      setStatus('ready');
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setStatus('notFound');
      else if (isNetworkError(err)) setStatus('offlineMissing');
      else setStatus('error');
    }
  }, [getArticle, slug]);

  useEffect(() => {
    void load();
    window.scrollTo({ top: 0 });
  }, [load]);

  useEffect(() => {
    if (article) document.title = `${article.title} · ABIPESCA Conecta`;
    return () => {
      document.title = 'ABIPESCA Conecta';
    };
  }, [article]);

  const goBack = () => {
    if (window.history.state && typeof window.history.state.idx === 'number' && window.history.state.idx > 0) navigate(-1);
    else navigate('/feed');
  };

  const share = async () => {
    if (!article) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: article.title, text: article.summary ?? undefined, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success(t('article.shared'));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      toast.error(t('article.shareFailed'));
    }
  };

  const lang = i18n.language === 'en' ? 'en' : currentLanguage();

  const roundButton =
    'flex size-11 items-center justify-center rounded-full bg-white/85 text-conecta-marinho shadow-conecta-1 backdrop-blur-md hover:bg-white';

  if (status !== 'ready' || !article) {
    return (
      <div className="flex min-h-[100dvh] flex-col">
        <div className="px-4 pt-[max(16px,env(safe-area-inset-top))]">
          <button type="button" onClick={goBack} aria-label={t('article.back')} className={roundButton}>
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
        </div>
        <main className="flex flex-1 flex-col justify-center pb-16">
          {status === 'loading' ? (
            <div role="status" aria-label={t('app.loading')} className="space-y-3 px-5">
              <div className="h-[240px] animate-pulse rounded-conecta-lg bg-white/70" />
              <div className="h-6 w-3/4 animate-pulse rounded bg-white/70" />
              <div className="h-6 w-1/2 animate-pulse rounded bg-white/70" />
            </div>
          ) : null}
          {status === 'notFound' ? (
            <StateMessage
              title={t('article.notFoundTitle')}
              body={t('article.notFoundBody')}
              action={<BackToFeed />}
            />
          ) : null}
          {status === 'offlineMissing' ? (
            <StateMessage
              title={t('article.offlineMissingTitle')}
              body={t('article.offlineMissingBody')}
              illustration="illustrations/illust-fisherman.webp"
              action={<BackToFeed />}
            />
          ) : null}
          {status === 'error' ? (
            <StateMessage
              role="alert"
              title={t('feed.errorTitle')}
              body={t('feed.errorBody')}
              action={
                <Button size="sm" onClick={() => void load()}>
                  {t('feed.retry')}
                </Button>
              }
            />
          ) : null}
        </main>
      </div>
    );
  }

  const published = formatDate(article.publishedAt, lang);
  const minutes = readingMinutes(article.content);

  return (
    <article className="pb-[calc(32px+env(safe-area-inset-bottom))]">
      <div className="relative flex h-[300px] items-center justify-center overflow-hidden bg-white sm:h-[340px]">
        {article.coverImageUrl ? (
          <img
            src={article.coverImageUrl}
            alt={t('article.coverAlt', { title: article.title })}
            className="size-full object-cover"
          />
        ) : (
          <img src={illustrationFor(article.slug)} alt="" aria-hidden="true" className="h-auto max-h-[280px] w-[85%] object-contain" />
        )}
        <div className="absolute inset-x-4 top-[max(16px,env(safe-area-inset-top))] flex justify-between">
          <button type="button" onClick={goBack} aria-label={t('article.back')} className={roundButton}>
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <button type="button" onClick={() => void share()} aria-label={t('article.share')} className={roundButton}>
            <Share2 aria-hidden="true" className="size-[18px]" />
          </button>
        </div>
      </div>

      <div className="relative -mt-6 rounded-t-[28px] bg-conecta-bege px-[22px] pt-5">
        {fromCache ? <OfflineBanner savedAt={savedAt} className="!mx-0 mb-4" /> : null}

        {article.category ? (
          <Link
            to={`/feed?category=${encodeURIComponent(article.category.slug)}`}
            className="conecta-hit inline-flex min-h-[32px] items-center rounded-full bg-conecta-verde-20 px-3 font-conecta-display text-[11px] font-bold uppercase tracking-conecta-eyebrow text-conecta-verde-escuro"
          >
            {article.category.title}
          </Link>
        ) : null}

        <h1 className="mb-0 mt-3 text-balance text-[26px] font-bold leading-[1.15] tracking-conecta-display text-conecta-marinho">
          {article.title}
        </h1>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-conecta-cinza-texto">
          {article.author?.name ? (
            <>
              <span
                aria-hidden="true"
                className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-conecta-verde to-conecta-azul font-conecta-display text-[11px] font-bold text-white"
              >
                {initials(article.author.name)}
              </span>
              <span className="font-semibold text-conecta-marinho">{article.author.name}</span>
            </>
          ) : null}
          {published ? (
            <>
              <span aria-hidden="true">·</span>
              <time dateTime={article.publishedAt ?? undefined}>{published}</time>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span>{t('feed.readTime', { count: minutes })}</span>
        </div>

        {article.summary ? (
          <p className="mb-0 mt-[18px] text-[16px] font-medium leading-[1.55] text-conecta-marinho">{article.summary}</p>
        ) : null}

        <div className="mt-4">
          <ArticleBody article={article} />
        </div>

        {article.tags.length > 0 ? (
          <section aria-label={t('article.tags')} className="mt-6">
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {article.tags.map((tag) => (
                <li key={tag.slug}>
                  <Link
                    to={`/explore?tag=${encodeURIComponent(tag.slug)}`}
                    className="inline-flex min-h-[44px] items-center rounded-full border border-conecta-marinho/10 bg-conecta-marinho/[0.04] px-3 text-[13px] font-medium text-conecta-marinho hover:bg-conecta-marinho/[0.08]"
                  >
                    #{tag.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
};

const BackToFeed = () => {
  const { t } = useTranslation();
  return (
    <Link
      to="/feed"
      className="inline-flex min-h-[44px] items-center rounded-full bg-conecta-verde-texto px-5 font-conecta-display text-[14px] font-semibold text-white"
    >
      {t('article.backToFeed')}
    </Link>
  );
};

export default ArticlePage;
