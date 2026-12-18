import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Flame } from 'lucide-react';
import type { ArticleSummaryInfo } from '../types/news';
import { illustrationFor } from '../utils/assets';
import { formatDate } from '../utils/format';
import { currentLanguage } from '../i18n';

const Cover = ({ article, className }: { article: ArticleSummaryInfo; className: string }) =>
  article.coverImageUrl ? (
    <img src={article.coverImageUrl} alt="" loading="lazy" className={`${className} object-cover`} />
  ) : (
    <img src={illustrationFor(article.slug)} alt="" loading="lazy" className={`${className} object-contain p-2`} />
  );

const Meta = ({ article, light = false }: { article: ArticleSummaryInfo; light?: boolean }) => {
  const parts = [article.author?.name, formatDate(article.publishedAt, currentLanguage())].filter(Boolean);
  return (
    <p className={`m-0 mt-2 truncate text-[12px] ${light ? 'text-white/60' : 'text-conecta-cinza-texto'}`}>{parts.join(' · ')}</p>
  );
};

/** Large featured card (navy block under the image) — first item of the feed */
export const FeaturedNewsCard = ({ article }: { article: ArticleSummaryInfo }) => {
  const { t } = useTranslation();
  return (
    <Link
      to={`/news/${encodeURIComponent(article.slug)}`}
      className="mx-[18px] mb-2 mt-3 block overflow-hidden rounded-conecta-lg bg-white shadow-conecta-3 transition-transform duration-150 ease-conecta hover:-translate-y-0.5"
    >
      <div className="relative flex h-[200px] items-center justify-center overflow-hidden bg-white sm:h-[240px]">
        <Cover article={article} className="size-full" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-conecta-amarelo px-2.5 py-1 font-conecta-display text-[11px] font-bold uppercase tracking-conecta-eyebrow text-conecta-marinho">
          <Flame aria-hidden="true" className="size-3" strokeWidth={2.2} />
          {t('feed.featured')}
        </span>
      </div>
      <div className="bg-conecta-marinho px-4 pb-4 pt-3.5">
        <p className="m-0 mb-2 font-conecta-display text-[11px] font-semibold uppercase tracking-conecta-eyebrow text-conecta-verde-claro">
          {article.category?.title}
        </p>
        <h2 className="m-0 text-[18px] font-bold leading-[1.25] tracking-conecta-title text-white">{article.title}</h2>
        <Meta article={article} light />
      </div>
    </Link>
  );
};

/** Compact list card (thumbnail + category + title) */
export const NewsCard = ({ article }: { article: ArticleSummaryInfo }) => (
  <Link
    to={`/news/${encodeURIComponent(article.slug)}`}
    className="flex min-h-[96px] items-center gap-3 rounded-conecta-card border border-conecta-marinho/[0.04] bg-white p-2.5 shadow-conecta-1 transition-transform duration-150 ease-conecta hover:-translate-y-0.5"
  >
    <span className="flex size-[76px] shrink-0 items-center justify-center overflow-hidden rounded-conecta-md bg-conecta-bege">
      <Cover article={article} className="size-full" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="mb-1 block truncate font-conecta-display text-[11px] font-semibold uppercase tracking-conecta-eyebrow text-conecta-verde-texto">
        {article.category?.title}
      </span>
      <span className="line-clamp-2 block font-conecta-display text-[14px] font-semibold leading-[1.3] tracking-[-0.01em] text-conecta-marinho">
        {article.title}
      </span>
      <Meta article={article} />
    </span>
  </Link>
);

export default NewsCard;
