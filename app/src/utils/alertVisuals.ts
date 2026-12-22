import {
  Bell,
  Calendar,
  FileText,
  Fish,
  Flag,
  Info,
  Megaphone,
  Scale,
  Ship,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AlertKind } from '../types/alerts';
import type { MemberAlertInfo } from '../types/alerts';

/**
 * Icon and color keys of the alerts (specs/013-member-alerts/research.md D6). The backend validates
 * the keys; each front maps them to a lucide icon and to a palette color. Unknown keys fall back
 * to a neutral icon/color so a key added later never breaks the list.
 */
export const ALERT_ICONS: Readonly<Record<string, LucideIcon>> = {
  'trending-up': TrendingUp,
  'trending-down': TrendingDown,
  flag: Flag,
  scale: Scale,
  calendar: Calendar,
  'alert-triangle': TriangleAlert,
  info: Info,
  fish: Fish,
  ship: Ship,
  'file-text': FileText,
  megaphone: Megaphone,
  bell: Bell,
};

/** Conecta palette (theme/tailwind.conecta.js) */
export const ALERT_COLORS: Readonly<Record<string, string>> = {
  green: '#009E7F',
  red: '#D7263D',
  navy: '#001D35',
  blue: '#004E7C',
  yellow: '#FFC72C',
  gray: '#6B7280',
};

export const FALLBACK_ICON: LucideIcon = Bell;
export const FALLBACK_COLOR = '#6B7280';

export interface AlertVisual {
  Icon: LucideIcon;
  color: string;
}

const own = (map: Readonly<Record<string, unknown>>, key: string | null | undefined): key is string =>
  typeof key === 'string' && Object.prototype.hasOwnProperty.call(map, key);

/** Icon + color of an alert; unknown keys fall back to the neutral bell/gray */
export const alertVisual = (icon: string | null | undefined, color: string | null | undefined): AlertVisual => ({
  Icon: own(ALERT_ICONS, icon) ? (ALERT_ICONS[icon] ?? FALLBACK_ICON) : FALLBACK_ICON,
  color: own(ALERT_COLORS, color) ? (ALERT_COLORS[color] ?? FALLBACK_COLOR) : FALLBACK_COLOR,
});

/** What tapping an alert does */
export type AlertDestination =
  | { type: 'none' }
  | { type: 'article'; path: string }
  | { type: 'unavailable' }
  | { type: 'external'; url: string };

/** Only absolute http(s) links are opened (the backend requires https) */
export const isSafeExternalUrl = (url: string | null | undefined): url is string => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

/**
 * Destination of an alert by kind: Avulso → nothing; Notícia → `/news/{slug}` (or "unavailable"
 * when the article is no longer visible); Externo → the external link.
 */
export const alertDestination = (
  alert: Pick<MemberAlertInfo, 'kind' | 'articleSlug' | 'articleUnavailable' | 'externalUrl'>,
): AlertDestination => {
  switch (alert.kind) {
    case AlertKind.Article:
      if (alert.articleUnavailable || !alert.articleSlug) return { type: 'unavailable' };
      return { type: 'article', path: `/news/${encodeURIComponent(alert.articleSlug)}` };
    case AlertKind.External:
      return isSafeExternalUrl(alert.externalUrl) ? { type: 'external', url: alert.externalUrl } : { type: 'none' };
    default:
      return { type: 'none' };
  }
};
