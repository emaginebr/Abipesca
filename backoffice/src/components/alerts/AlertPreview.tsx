import { useTranslation } from 'react-i18next';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import { cn } from '../../lib/utils';
import { alertVisual } from '../../lib/alertVisuals';
import { AlertKind, type AlertKindValue } from '../../types/alerts';

interface AlertBadgeProps {
  icon: string;
  color: string;
  size?: 'sm' | 'md';
  className?: string;
}

/** Icon tile of an alert as drawn in the app Conecta (tinted square + colored icon). */
export function AlertBadge({ icon, color, size = 'md', className }: AlertBadgeProps) {
  const { Icon, hex } = alertVisual(icon, color);
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center',
        size === 'sm' ? 'h-9 w-9 rounded-[10px]' : 'h-10 w-10 rounded-xl',
        className,
      )}
      style={{ backgroundColor: `${hex}1F`, boxShadow: `inset 0 0 0 1px ${hex}33` }}
      aria-hidden="true"
    >
      <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]'} style={{ color: hex }} strokeWidth={2} />
    </span>
  );
}

interface AlertPreviewProps {
  kind: AlertKindValue;
  message: string;
  icon: string;
  color: string;
  /** Category title (feature 014); when set it is the colored label and the kind follows in gray */
  categoryTitle?: string | null;
}

/**
 * Live preview of an alert inside a miniature "Alertas" screen of the app Conecta
 * (design/prototipo-conecta, screens-conta.jsx): white card, tinted icon tile, category (or kind)
 * label in the alert color, message in Poppins, relative time. Clickable kinds show the affordance
 * the app shows.
 */
export function AlertPreview({ kind, message, icon, color, categoryTitle = null }: AlertPreviewProps) {
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { hex } = alertVisual(icon, color);
  const kindLabel =
    kind === AlertKind.Article ? t('alerts.kindArticle') : kind === AlertKind.External ? t('alerts.kindExternal') : t('alerts.kindStandalone');
  const text = message.trim() || t('alerts.previewPlaceholder');

  return (
    <figure className="m-0">
      <figcaption className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {t('alerts.previewTitle')}
      </figcaption>
      <div
        className="relative overflow-hidden rounded-[22px] p-3.5"
        style={{ background: 'linear-gradient(160deg, #F4F6F8 0%, #E9EEF2 100%)' }}
      >
        {/* faux status bar of the phone */}
        <div className="mb-3 flex items-center justify-between px-1 text-[11px] font-semibold text-[#001D35]/60">
          <span className="font-display">ABIPESCA Conecta</span>
          <span>{t('alerts.previewNow')}</span>
        </div>
        <div
          className="flex items-start gap-3 rounded-2xl bg-white p-3.5"
          style={{ border: '1px solid rgba(0,29,53,0.06)', boxShadow: '0 1px 2px rgba(0,29,53,0.06)' }}
        >
          <AlertBadge icon={icon} color={color} />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex min-w-0 items-center gap-2">
              {categoryTitle ? (
                <>
                  <span className="truncate font-display text-[10px] font-bold uppercase tracking-[0.08em]" style={{ color: hex }}>
                    {categoryTitle}
                  </span>
                  <span className="shrink-0 font-display text-[10px] font-bold uppercase tracking-[0.08em] text-[#6B7280]">
                    {kindLabel}
                  </span>
                </>
              ) : (
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.08em]" style={{ color: hex }}>
                  {kindLabel}
                </span>
              )}
              <span className="h-1.5 w-1.5 rounded-full bg-[#FFC72C]" aria-hidden="true" />
            </div>
            <p
              className={cn(
                'break-words font-display text-[14px] font-semibold leading-[1.3] tracking-[-0.01em]',
                message.trim() ? 'text-[#001D35]' : 'italic text-[#001D35]/40',
              )}
            >
              {text}
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-[#A6AAB2]">{t('alerts.previewTime')}</p>
          </div>
          {kind === AlertKind.Article && (
            <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-[#001D35]/40" aria-hidden="true" />
          )}
          {kind === AlertKind.External && (
            <ExternalLink className="mt-2 h-4 w-4 shrink-0 text-[#001D35]/40" aria-hidden="true" />
          )}
        </div>
      </div>
    </figure>
  );
}
