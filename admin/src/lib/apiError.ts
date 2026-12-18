import type { TFunction } from 'i18next';
import { ApiError } from '../services/authService';

/**
 * Converts an error thrown by authService into a user-facing message.
 * 429 → localized rate-limit message; otherwise the server message as-is.
 */
export function getApiErrorMessage(err: unknown, t: TFunction, fallbackKey = 'auth.genericError'): string {
  if (err instanceof ApiError) {
    if (err.status === 429) return t('auth.rateLimited');
    if (err.status === 403) return t('auth.forbidden');
    if (err.message && !/^HTTP \d+$/.test(err.message)) return err.message;
  }
  return t(fallbackKey);
}
