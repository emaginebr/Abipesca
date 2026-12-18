import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { Eyebrow } from '../components/Eyebrow';
import { FeaturedNewsCard, NewsCard } from '../components/NewsCard';
import { OfflineBanner } from '../components/OfflineBanner';
import { StateMessage } from '../components/StateMessage';
import { useNews } from '../hooks/useNews';
import { currentLanguage } from '../i18n';
import type { ArticleSummaryInfo, CategoryInfo } from '../types/news';
import { firstName, formatToday } from '../utils/format';

type Status = 'loading' | 'ready' | 'error';

/** Top-level categories (the "editorias"), ordered like the backoffice */
export const topLevelCategories = (categories: CategoryInfo[]): CategoryInfo[] =>
  categories
    .filter((c) => c.parentId === null)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));

const greetingKey = (hour: number): string => {
  if (hour < 12) return 'feed.greetingMorning';
  if (hour < 18) return 'feed.greetingAfternoon';
  return 'feed.greetingEvening';
};

/** News feed (prototype `ScreenFeed`): real categories as chips, infinite scroll, offline cache */
export const FeedPage = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { categories, loadTaxonomy, getFeed } = useNews();
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category');

  const [items, setItems] = useState<ArticleSummaryInfo[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState<Status>('loading');
  const [loadingMore, setLoadingMore] = useState(false);
  const [offlineSavedAt, setOfflineSavedAt] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);

  const editorias = useMemo(() => topLevelCategories(categories), [categories]);
  const lang = i18n.language === 'en' ? 'en' : currentLanguage();

  useEffect(() => {
    void loadTaxonomy();
  }, [loadTaxonomy]);

  const loadFirstPage = useCallback(async () => {
    const id = ++requestId.current;
    setStatus('loading');
    setItems([]);
    setPage(1);
    try {
      const result = await getFeed(category, 1);
      if (id !== requestId.current) return;
      setItems(result.data.items);
      setTotalPages(result.fromCache ? 1 : Math.max(1, result.data.totalPages));
      setFromCache(result.fromCache);
      setOfflineSavedAt(result.savedAt);
      setStatus('ready');
    } catch {
      if (id !== requestId.current) return;
      setStatus('error');
    }
  }, [category, getFeed]);

  useEffect(() => {
    void loadFirstPage();
  }, [loadFirstPage]);

  const hasMore = status === 'ready' && !fromCache && page < totalPages;

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const next = page + 1;
      const result = await getFeed(category, next);
      if (id !== requestId.current) return;
      setItems((prev) => {
        const seen = new Set(prev.map((a) => a.articleId));
        return [...prev, ...result.data.items.filter((a) => !seen.has(a.articleId))];
      });
      setPage(next);
      setTotalPages(Math.max(1, result.data.totalPages));
    } catch {
      // The "Carregar mais" button stays available to retry
    } finally {
      setLoadingMore(false);
    }
  }, [category, getFeed, hasMore, loadingMore, page]);

  // Infinite scroll: load the next page when the sentinel gets near the viewport
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  const selectCategory = (slug: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set('category', slug);
    else next.delete('category');
    setSearchParams(next, { replace: true });
  };

  const [featured, ...rest] = items;
  const name = firstName(user?.name);

  return (
    <>
      <section className="px-[18px] pb-3.5 pt-1">
        <Eyebrow>{formatToday(lang)}</Eyebrow>
        <h1 className="mb-1 mt-1.5 text-[28px] font-bold leading-[1.1] tracking-conecta-display text-conecta-marinho">
          {t(greetingKey(new Date().getHours()))} <span className="text-conecta-verde-texto">{name ? `${name}.` : ''}</span>
        </h1>
        <p className="m-0 text-[14px] text-conecta-cinza-texto">{t('feed.whatsNew')}</p>
      </section>

      {editorias.length > 0 ? (
        <div role="group" aria-label={t('feed.editorias')} className="conecta-rail flex gap-2 overflow-x-auto px-[18px] pb-1.5">
          <Chip active={!category} pressed={!category} onClick={() => selectCategory(null)}>
            {t('feed.all')}
          </Chip>
          {editorias.map((c) => (
            <Chip key={c.categoryId} active={category === c.slug} pressed={category === c.slug} onClick={() => selectCategory(c.slug)}>
              {c.title}
            </Chip>
          ))}
        </div>
      ) : null}

      {fromCache ? <OfflineBanner savedAt={offlineSavedAt} className="mt-3" /> : null}

      <div aria-busy={status === 'loading'} aria-live="polite">
        {status === 'loading' ? <FeedSkeleton /> : null}

        {status === 'error' ? (
          <div className="mt-4">
            <StateMessage
              role="alert"
              title={t('feed.errorTitle')}
              body={t('feed.errorBody')}
              illustration="illustrations/illust-net.webp"
              action={
                <Button onClick={() => void loadFirstPage()} size="sm">
                  {t('feed.retry')}
                </Button>
              }
            />
          </div>
        ) : null}

        {status === 'ready' && items.length === 0 ? (
          <div className="mt-4">
            <StateMessage title={t('feed.emptyTitle')} body={t('feed.emptyBody')} illustration="illustrations/illust-fish-assorted.webp" />
          </div>
        ) : null}

        {status === 'ready' && featured ? (
          <>
            <FeaturedNewsCard article={featured} />
            <ul className="m-0 flex list-none flex-col gap-2.5 px-[18px] pt-1">
              {rest.map((article) => (
                <li key={article.articleId} className="animate-conecta-rise">
                  <NewsCard article={article} />
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>

      {hasMore ? (
        <div ref={sentinelRef} className="flex justify-center px-[18px] pb-2 pt-4">
          <Button variant="outline" size="sm" loading={loadingMore} loadingText={t('feed.loadingMore')} onClick={() => void loadMore()}>
            {t('feed.loadMore')}
          </Button>
        </div>
      ) : null}
      {status === 'ready' && items.length > 0 && !hasMore && !fromCache ? (
        <p className="m-0 px-[18px] pt-5 text-center text-[12px] text-conecta-cinza-texto">{t('feed.end')}</p>
      ) : null}
    </>
  );
};

const FeedSkeleton = () => {
  const { t } = useTranslation();
  return (
    <div className="px-[18px] pt-3" role="status" aria-label={t('app.loading')}>
      <div className="h-[300px] animate-pulse rounded-conecta-lg bg-white/70" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="mt-2.5 flex h-[96px] animate-pulse items-center gap-3 rounded-conecta-card bg-white/70 p-2.5">
          <div className="size-[76px] rounded-conecta-md bg-conecta-bege" />
          <div className="flex-1 space-y-2">
            <div className="h-2.5 w-1/4 rounded bg-conecta-bege" />
            <div className="h-3 w-5/6 rounded bg-conecta-bege" />
            <div className="h-3 w-2/3 rounded bg-conecta-bege" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default FeedPage;
