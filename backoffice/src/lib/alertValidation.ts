import type { TFunction } from 'i18next';
import type { AlertFieldErrors } from '../Services/alertService';
import { ALERT_MESSAGE_MAX, ALERT_URL_MAX, AlertKind, type AlertKindValue } from '../types/alerts';
import { isAlertColorKey, isAlertIconKey } from './alertVisuals';

/** Removes line breaks typed or pasted into the message (the alert is a single sentence). */
export const sanitizeAlertMessage = (value: string): string => value.replace(/[\r\n\u2028\u2029]+/g, ' ');

/** Absolute https:// URL (what the backend accepts for kind External). */
export const isHttpsUrl = (value: string): boolean => {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && url.hostname.length > 0;
  } catch {
    return false;
  }
};

/** Message + icon + color rules shared by the alert form and the article "create alert" section. */
export function validateAlertCore(
  input: { message: string; icon: string; color: string },
  t: TFunction,
): AlertFieldErrors {
  const errors: AlertFieldErrors = {};
  const message = input.message.trim();
  if (!message) errors.message = [t('alerts.messageRequired')];
  else if (message.length > ALERT_MESSAGE_MAX) errors.message = [t('alerts.messageTooLong', { max: ALERT_MESSAGE_MAX })];
  else if (/[\r\n]/.test(message)) errors.message = [t('alerts.messageNoLineBreaks')];
  if (!isAlertIconKey(input.icon)) errors.icon = [t('alerts.iconRequired')];
  if (!isAlertColorKey(input.color)) errors.color = [t('alerts.colorRequired')];
  return errors;
}

/** Full rules of AlertInsertInfo (mirrors backend AlertInsertInfoValidator). */
export function validateAlert(
  input: { kind: AlertKindValue; message: string; icon: string; color: string; articleId: number | null; externalUrl: string },
  t: TFunction,
): AlertFieldErrors {
  const errors = validateAlertCore(input, t);
  if (input.kind === AlertKind.Article && input.articleId === null) {
    errors.articleId = [t('alerts.articleRequired')];
  }
  if (input.kind === AlertKind.External) {
    const url = input.externalUrl.trim();
    if (!url) errors.externalUrl = [t('alerts.urlRequired')];
    else if (url.length > ALERT_URL_MAX) errors.externalUrl = [t('alerts.urlTooLong', { max: ALERT_URL_MAX })];
    else if (!isHttpsUrl(url)) errors.externalUrl = [t('alerts.urlInvalid')];
  }
  return errors;
}
