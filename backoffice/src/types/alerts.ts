/**
 * Alerts Types — contract of the Abipesca API editor alerts routes (/news/alerts).
 * See specs/013-member-alerts/contracts/alerts-api.md and data-model.md.
 */

export type { PagedResult } from './news';

/** `AlertKind`: Standalone=1 (Avulso), Article=2 (Notícia), External=3 (Externo) */
export const AlertKind = {
  Standalone: 1,
  Article: 2,
  External: 3,
} as const;
export type AlertKindValue = (typeof AlertKind)[keyof typeof AlertKind];

/** `AlertSource`: Manual=1 (created in Alertas), Article=2 (created by the article form) */
export const AlertSource = {
  Manual: 1,
  Article: 2,
} as const;
export type AlertSourceValue = (typeof AlertSource)[keyof typeof AlertSource];

/** `AlertStatus`: Pending=1 (waiting for the article to be published), Published=2 */
export const AlertStatus = {
  Pending: 1,
  Published: 2,
} as const;
export type AlertStatusValue = (typeof AlertStatus)[keyof typeof AlertStatus];

/** Author reference embedded in an alert */
export interface AlertAuthorRef {
  userId: number;
  name: string;
}

/** Alert (editor view) — GET /news/alerts and /news/alerts/{id} */
export interface AlertInfo {
  alertId: number;
  kind: AlertKindValue;
  source: AlertSourceValue;
  message: string;
  /** Icon key (research D6) */
  icon: string;
  /** Color key (research D6) */
  color: string;
  articleId: number | null;
  articleTitle: string | null;
  articleSlug: string | null;
  externalUrl: string | null;
  status: AlertStatusValue;
  publishedAt: string | null;
  pushSentAt: string | null;
  author: AlertAuthorRef | null;
  createdAt: string;
  updatedAt: string;
}

/** Create / update body — POST/PUT /news/alerts */
export interface AlertInsertInfo {
  kind: AlertKindValue;
  message: string;
  icon: string;
  color: string;
  /** Required when kind = Article (published article); null otherwise */
  articleId: number | null;
  /** Required when kind = External (absolute https:// URL); null otherwise */
  externalUrl: string | null;
}

/** Query string of GET /news/alerts */
export interface AlertSearchParams {
  page?: number;
  pageSize?: number;
}

/** Alert embedded in the article payload (ArticleInsertInfo.alert) — sent as null when unchecked */
export interface ArticleAlertInput {
  message: string;
  icon: string;
  color: string;
}

/** Alert embedded in the article response (ArticleInfo.alert) */
export interface ArticleAlertInfo {
  alertId: number;
  message: string;
  icon: string;
  color: string;
  status: AlertStatusValue;
  publishedAt: string | null;
}

/** Validation limits mirrored from the backend validator (AlertInsertInfoValidator) */
export const ALERT_MESSAGE_MAX = 140;
export const ALERT_URL_MAX = 2048;
