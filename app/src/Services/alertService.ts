import { API_BASE, ApiError, TOKEN_STORAGE_KEY } from './authService';
import type { ApiErrorBody } from '../types/auth';
import type { CachedValue } from '../types/news';
import type { MemberAlertFeed, UnreadCountInfo } from '../types/alerts';
import { offlineCache } from './offlineCache';
import { isNetworkError } from './newsService';

export const ALERTS_PAGE_SIZE = 30;

interface AlertServiceConfig {
  /** Called on 401 (session expired) */
  onUnauthorized?: () => void;
}

const isErrorBody = (value: unknown): value is ApiErrorBody =>
  typeof value === 'object' && value !== null && ('mensagem' in value || 'erros' in value);

/**
 * Alert Service — member alerts of the Abipesca API (GET /me/alerts, GET /me/alerts/unread-count,
 * POST /me/alerts/read). Never cached by the service worker; the last list is kept in localStorage.
 */
export class AlertService {
  private config: AlertServiceConfig;

  constructor(config: AlertServiceConfig = {}) {
    this.config = config;
  }

  /** Register the callback invoked on 401 */
  setOnUnauthorized(callback: (() => void) | undefined): void {
    this.config.onUnauthorized = callback;
  }

  private getHeaders(withBody = false): HeadersInit {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (withBody) headers['Content-Type'] = 'application/json';
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (response.status === 401) this.config.onUnauthorized?.();
    if (!response.ok) {
      let message = '';
      let erros: string[] = [];
      const text = await response.text();
      if (text) {
        try {
          const parsed: unknown = JSON.parse(text);
          if (isErrorBody(parsed)) {
            erros = parsed.erros ?? [];
            message = parsed.mensagem || erros.join(' ');
          }
        } catch {
          message = '';
        }
      }
      throw new ApiError(message || `HTTP ${response.status}`, response.status, erros);
    }
    if (response.status === 204) return undefined as T;
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  /** GET /me/alerts — published alerts of the last 90 days, newest first */
  async getFeed(page = 1, pageSize = ALERTS_PAGE_SIZE): Promise<MemberAlertFeed> {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    const response = await fetch(`${API_BASE}/me/alerts?${params.toString()}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    return this.handleResponse<MemberAlertFeed>(response);
  }

  /** First page of the feed with offline fallback (last list stored in localStorage) */
  async getFeedCached(): Promise<CachedValue<MemberAlertFeed>> {
    try {
      const data = await this.getFeed(1);
      offlineCache.saveAlerts(data);
      return { data, fromCache: false, savedAt: null };
    } catch (err) {
      if (isNetworkError(err)) {
        const cached = offlineCache.getAlerts<MemberAlertFeed>();
        if (cached) return { data: cached.data, fromCache: true, savedAt: cached.savedAt || null };
      }
      throw err;
    }
  }

  /** GET /me/alerts/unread-count */
  async getUnreadCount(): Promise<number> {
    const response = await fetch(`${API_BASE}/me/alerts/unread-count`, { method: 'GET', headers: this.getHeaders() });
    const data = await this.handleResponse<UnreadCountInfo>(response);
    return data?.unreadCount ?? 0;
  }

  /** POST /me/alerts/read — marks every alert as read (now) */
  async markAllRead(): Promise<void> {
    const response = await fetch(`${API_BASE}/me/alerts/read`, { method: 'POST', headers: this.getHeaders(true) });
    await this.handleResponse<void>(response);
  }
}

export const alertService = new AlertService();
export default AlertService;
