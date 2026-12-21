import type { TFunction } from 'i18next';
import { ApiError } from '../../Services/authService';
import { getApiErrorMessage } from '../../lib/apiError';

/** AI errors: 429 here is the daily quota (server message), not the auth rate limit. */
export function getAiErrorMessage(err: unknown, t: TFunction): string {
  if (err instanceof ApiError && (err.status === 429 || err.status === 502 || err.status === 503) && err.message
    && !/^HTTP \d+$/.test(err.message)) {
    return err.message;
  }
  return getApiErrorMessage(err, t, 'ai.failed');
}
