/**
 * Member alerts (specs/013-member-alerts/contracts/alerts-api.md — `me/alerts` and push).
 */

/** `AlertKind`: Standalone=1 (Avulso), Article=2 (Notícia), External=3 (Externo) */
export const AlertKind = {
  Standalone: 1,
  Article: 2,
  External: 3,
} as const;
export type AlertKind = (typeof AlertKind)[keyof typeof AlertKind];

/** Category of an alert (news categories, specs/014-alert-categories) */
export interface AlertCategoryRef {
  categoryId: number;
  title: string;
}

/** Item of the member feed (`MemberAlertInfo`) */
export interface MemberAlertInfo {
  alertId: number;
  kind: AlertKind;
  message: string;
  /** Optional category (feature 014); null/absent = "sem categoria" (also older offline caches) */
  category?: AlertCategoryRef | null;
  /** Icon key (research D6) — mapped to a lucide icon by utils/alertVisuals */
  icon: string;
  /** Color key (research D6) — mapped to a palette color by utils/alertVisuals */
  color: string;
  articleSlug: string | null;
  /** The linked article is no longer visible to this member */
  articleUnavailable: boolean;
  externalUrl: string | null;
  publishedAt: string;
  isNew: boolean;
}

/** GET /me/alerts */
export interface MemberAlertFeed {
  items: MemberAlertInfo[];
  page: number;
  pageSize: number;
  total: number;
  unreadCount: number;
  lastReadAt: string | null;
}

/** GET /me/alerts/unread-count */
export interface UnreadCountInfo {
  unreadCount: number;
}

/** GET /push/config (anonymous) */
export interface PushConfigInfo {
  enabled: boolean;
  vapidPublicKey: string;
}

/** POST /me/push-subscriptions */
export interface PushSubscriptionInfo {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}
