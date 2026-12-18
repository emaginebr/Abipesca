import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { Eyebrow } from '../components/Eyebrow';
import { NewsCard } from '../components/NewsCard';
import { StateMessage } from '../components/StateMessage';
import { useNews } from '../hooks/useNews';
import type { ArticleSummaryInfo } from '../types/news';
import { ILLUSTRATIONS, asset } from '../utils/assets';
import { topLevelCategories } from './FeedPage';

/** Minimum characters for the free search */
export const MIN_SEARCH_CHARS = 2;
const DEBOUNCE_MS = 350;
const RESULTS_PAGE_SIZE = 20;

/** Accent colors of the prototype's category cards (cycled; the categories themselves are real) */
const CARD_ACCENTS = ['#009E7F', '#004E7C', '#001D35', '#FFC72C', '#66CDAA', '#FF7A1A'] as const;

type SearchStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Explore (prototype `ScreenSearch`): search (>= 2 chars), popular tags, categories, results */
export const ExplorePage = () => {
  const { t } = useTranslation();
  const { categories, popularTags, loading: taxonomyLoading, error: taxonomyError, loadTaxonomy, search } = useNews();
  const [searchParams, setSearchParams] = useSearchParams();
  const tag = searchParams.get('tag');
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const [results, setResults] = useState<ArticleSummaryInfo[]>([]);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);

  useEffect(() => {
    void loadTaxonomy();
  }, [loadTaxonomy]);

  const term = query.trim();
  const active: { q?: string; tag?: string } | null = useMemo(() => {
    if (term.length >= MIN_SEARCH_CHARS) return { q: term };
    if (tag) return { tag };
    return null;
  }, [tag, term]);

  useEffect(() => {
    if (!active) {
      requestId.current += 1;
      setStatus('idle');
      setResults([]);
      return undefined;
    }
    const id = ++requestId.current;
    setStatus('loading');
    const timer = setTimeout(
      () => {
        search({ ...active, page: 1, pageSize: RESULTS_PAGE_SIZE })
          .then((result) => {
            if (id !== requestId.current) return;
            setResults(result.items);
            setStatus('ready');
          })
          .catch(() => {
            if (id === requestId.current) setStatus('error');
          });
      },
      active.q ? DEBOUNCE_MS : 0,
    );
    return () => clearTimeout(timer);
  }, [active, search]);

  // Keep ?q in the URL so back/forward restores the search
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (term.length >= MIN_SEARCH_CHARS) next.set('q', term);
    else next.delete('q');
    if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
  }, [term, searchParams, setSearchParams]);

  const selectTag = (slug: string | null) => {
    setQuery('');
    const next = new URLSearchParams();
    if (slug) next.set('tag', slug);
    setSearchParams(next, { replace: true });
  };

  const tagTitle = popularTags.find((p) => p.slug === tag)?.title ?? tag ?? '';
  const editorias = useMemo(() => topLevelCategories(categories).filter((c) => c.articleCount > 0), [categories]);
  const showShortHint = term.length > 0 && term.length < MIN_SEARCH_CHARS;

  return (
    <>
      <section className="px-[18px] pb-1 pt-1">
        <Eyebrow>{t('explore.eyebrow')}</Eyebrow>
        <h1 className="mb-1 mt-1.5 text-[28px] font-bold leading-[1.1] tracking-conecta-display text-conecta-marinho">
          <span className="text-conecta-verde-texto">{t('explore.titleAccent')}</span> {t('explore.titleTail')}
        </h1>
      </section>

      <form role="search" onSubmit={(e) => e.preventDefault()} className="px-[18px] pt-3">
        <label htmlFor="conecta-search" className="sr-only">
          {t('explore.searchLabel')}
        </label>
        <div className="flex min-h-[52px] items-center gap-2.5 rounded-conecta-card border border-conecta-marinho/[0.06] bg-white px-4 shadow-conecta-1 focus-within:border-conecta-verde focus-within:shadow-conecta-focus">
          <Search aria-hidden="true" className="size-[18px] shrink-0 text-conecta-verde-texto" />
          <input
            ref={inputRef}
            id="conecta-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('explore.searchPlaceholder')}
            aria-describedby={showShortHint ? 'conecta-search-hint' : undefined}
            className="min-h-[44px] w-full min-w-0 flex-1 border-0 bg-transparent p-0 text-[15px] text-conecta-marinho outline-none placeholder:text-conecta-cinza-60 focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={t('explore.clearSearch')}
              className="conecta-hit flex size-8 items-center justify-center rounded-full text-conecta-cinza-texto hover:text-conecta-marinho"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </div>
        {showShortHint ? (
          <p id="conecta-search-hint" className="mb-0 ml-1 mt-2 text-[12px] text-conecta-cinza-texto">
            {t('explore.minChars')}
          </p>
        ) : null}
      </form>

      {active ? (
        <section aria-live="polite" aria-busy={status === 'loading'} className="pt-5">
          <div className="flex items-center justify-between gap-3 px-[18px] pb-2.5">
            <h2 className="m-0 font-conecta-display text-[12px] font-semibold uppercase tracking-conecta-eyebrow text-conecta-cinza-texto">
              {active.q ? t('explore.resultsFor', { q: active.q }) : t('explore.tagResults', { tag: tagTitle })}
            </h2>
            {!active.q && tag ? (
              <button
                type="button"
                onClick={() => selectTag(null)}
                className="min-h-[44px] shrink-0 text-[13px] font-semibold text-conecta-verde-texto"
              >
                {t('explore.clearFilter')}
              </button>
            ) : null}
          </div>
          {status === 'loading' ? (
            <div role="status" aria-label={t('app.loading')} className="space-y-2.5 px-[18px]">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[96px] animate-pulse rounded-conecta-card bg-white/70" />
              ))}
            </div>
          ) : null}
          {status === 'error' ? (
            <StateMessage role="alert" title={t('feed.errorTitle')} body={t('explore.errorBody')} />
          ) : null}
          {status === 'ready' && results.length === 0 ? (
            <StateMessage title={t('explore.noResults')} illustration="illustrations/illust-sardines.webp" />
          ) : null}
          {status === 'ready' && results.length > 0 ? (
            <ul className="m-0 flex list-none flex-col gap-2.5 px-[18px] py-0">
              {results.map((article) => (
                <li key={article.articleId}>
                  <NewsCard article={article} />
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : (
        <>
          <section aria-labelledby="conecta-trending" className="px-[18px] pt-6">
            <h2
              id="conecta-trending"
              className="m-0 mb-2.5 font-conecta-display text-[12px] font-semibold uppercase tracking-conecta-eyebrow text-conecta-cinza-texto"
            >
              {t('explore.trending')}
            </h2>
            {popularTags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {popularTags.map((p) => (
                  <Chip key={p.tagId} onClick={() => selectTag(p.slug)}>
                    {p.title}
                  </Chip>
                ))}
              </div>
            ) : (
              <p className="m-0 text-[13px] text-conecta-cinza-texto">
                {taxonomyLoading ? t('app.loading') : t('explore.noTags')}
              </p>
            )}
          </section>

          <section aria-labelledby="conecta-categories" className="px-[18px] pt-6">
            <h2
              id="conecta-categories"
              className="m-0 mb-2.5 font-conecta-display text-[12px] font-semibold uppercase tracking-conecta-eyebrow text-conecta-cinza-texto"
            >
              {t('explore.categories')}
            </h2>
            {taxonomyError && categories.length === 0 ? (
              <div className="-mx-[18px]">
                <StateMessage
                  role="alert"
                  title={t('feed.errorTitle')}
                  body={t('explore.errorBody')}
                  action={
                    <Button size="sm" onClick={() => void loadTaxonomy(true)}>
                      {t('feed.retry')}
                    </Button>
                  }
                />
              </div>
            ) : null}
            {!taxonomyError && editorias.length === 0 ? (
              <p className="m-0 text-[13px] text-conecta-cinza-texto">
                {taxonomyLoading ? t('app.loading') : t('explore.noCategories')}
              </p>
            ) : null}
            <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0">
              {editorias.map((c, index) => {
                const color = CARD_ACCENTS[index % CARD_ACCENTS.length] ?? CARD_ACCENTS[0];
                const illustration = ILLUSTRATIONS[index % ILLUSTRATIONS.length] ?? ILLUSTRATIONS[0];
                return (
                  <li key={c.categoryId}>
                    <Link
                      to={`/feed?category=${encodeURIComponent(c.slug)}`}
                      className="relative flex min-h-[116px] flex-col justify-between overflow-hidden rounded-conecta-card border border-conecta-marinho/[0.04] bg-white p-3.5 shadow-conecta-1 transition-transform duration-150 ease-conecta hover:-translate-y-0.5"
                    >
                      <img
                        src={asset(illustration)}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        className="pointer-events-none absolute -bottom-2 -right-3 w-[96px] opacity-[0.22]"
                      />
                      <span
                        aria-hidden="true"
                        className="flex size-9 items-center justify-center rounded-conecta-sm font-conecta-display text-[15px] font-bold"
                        style={{ backgroundColor: `${color}1F`, color: color === '#FFC72C' ? '#8A6A00' : color }}
                      >
                        {c.title.charAt(0).toUpperCase()}
                      </span>
                      <span className="relative mt-3">
                        <span className="block font-conecta-display text-[15px] font-bold leading-tight tracking-[-0.02em] text-conecta-marinho">
                          {c.title}
                        </span>
                        <span className="mt-0.5 block text-[12px] text-conecta-cinza-texto">
                          {t('explore.articles', { count: c.articleCount })}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </>
  );
};

export default ExplorePage;
