import type { TFunction } from 'i18next';
import { ApiError } from '../../Services/authService';

/** Minimum password length (backend AuthValidators.MIN_PASSWORD_LENGTH) */
export const MIN_PASSWORD = 8;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** User-facing message for an error thrown by authService (texts of the Conecta namespace) */
export const authErrorMessage = (err: unknown, t: TFunction): string => {
  if (err instanceof ApiError) {
    if (err.status === 429) return t('auth.rateLimited');
    if (err.status === 403) return t('auth.forbidden');
    if (err.message && !/^HTTP \d+$/.test(err.message)) return err.message;
  }
  if (err instanceof TypeError || (typeof navigator !== 'undefined' && navigator.onLine === false)) return t('auth.offline');
  return t('auth.genericError');
};
