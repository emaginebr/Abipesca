import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { currentLanguage } from '../../i18n';
import { AlertKind } from '../../types/alerts';
import type { MemberAlertInfo } from '../../types/alerts';
import { alertDestination, alertVisual } from '../../utils/alertVisuals';
import { formatRelative } from '../../utils/format';

const kindLabelKey = (kind: number): 'alerts.kindArticle' | 'alerts.kindExternal' | 'alerts.kindStandalone' => {
  if (kind === AlertKind.Article) return 'alerts.kindArticle';
  if (kind === AlertKind.External) return 'alerts.kindExternal';
  return 'alerts.kindStandalone';
};

/**
 * One alert of the list (prototype `ScreenAlerts` card): tinted icon, category label (uppercase, in
 * the alert color — feature 014) followed by the kind, "novo" dot,
 * message and relative time. Tap by kind: Avulso does nothing, Notícia opens the story in the app
 * (or warns that it is unavailable), Externo opens the link outside the app.
 */
export const AlertItem = ({ alert }: { alert: MemberAlertInfo }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { Icon, color } = alertVisual(alert.icon, alert.color);
  const destination = alertDestination(alert);
  const time = formatRelative(alert.publishedAt, currentLanguage());

  const body = (
    <>
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${color}1F` }}
      >
        <Icon className="size-[18px]" style={{ color }} strokeWidth={1.9} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="mb-1 flex min-w-0 items-center gap-2">
          {alert.category ? (
            <>
              <span
                className="truncate font-conecta-display text-[9px] font-bold uppercase tracking-conecta-eyebrow"
                style={{ color }}
                data-testid="alert-category"
              >
                <span className="sr-only">{t('alerts.categoryLabel')}: </span>
                {alert.category.title}
              </span>
              <span className="shrink-0 font-conecta-display text-[9px] font-bold uppercase tracking-conecta-eyebrow text-conecta-cinza-texto">
                {t(kindLabelKey(alert.kind))}
              </span>
            </>
          ) : (
            <span className="font-conecta-display text-[9px] font-bold tracking-conecta-eyebrow" style={{ color }}>
              {t(kindLabelKey(alert.kind))}
            </span>
          )}
          {alert.isNew ? (
            <span className="flex items-center gap-1" data-testid="alert-new">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-conecta-amarelo" />
              <span className="sr-only">{t('alerts.newLabel')}</span>
            </span>
          ) : null}
        </span>
        <span className="block font-conecta-display text-[14px] font-semibold leading-[1.25] tracking-conecta-title text-conecta-marinho">
          {alert.message}
        </span>
        {time ? (
          <time dateTime={alert.publishedAt} className="mt-1.5 block text-[11px] font-medium text-conecta-cinza-texto">
            {time}
          </time>
        ) : null}
      </span>
    </>
  );

  const baseClass = `relative flex w-full items-start gap-3 rounded-2xl border bg-white p-3.5 text-left ${
    alert.isNew ? 'border-conecta-amarelo/60 shadow-conecta-1' : 'border-conecta-marinho/[0.04]'
  }`;

  if (destination.type === 'none') {
    return <div className={baseClass}>{body}</div>;
  }

  if (destination.type === 'external') {
    return (
      <a
        href={destination.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${alert.message} — ${t('alerts.openExternal')}`}
        className={`${baseClass} transition duration-150 ease-conecta hover:border-conecta-verde/30 active:scale-[0.99]`}
      >
        {body}
        <ExternalLink aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-conecta-cinza-60" />
      </a>
    );
  }

  const onClick = () => {
    if (destination.type === 'article') navigate(destination.path);
    else toast.info(t('alerts.articleUnavailable'), { description: t('alerts.articleUnavailableBody') });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${alert.message} — ${destination.type === 'article' ? t('alerts.openArticle') : t('alerts.articleUnavailable')}`}
      className={`${baseClass} transition duration-150 ease-conecta hover:border-conecta-verde/30 active:scale-[0.99]`}
    >
      {body}
      <ChevronRight aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-conecta-cinza-60" />
    </button>
  );
};

export default AlertItem;
