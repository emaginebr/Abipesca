import type { AlertInfo, AlertInsertInfo, AlertSearchParams, PagedResult } from '../types/alerts';
import type { ApiErrorBody } from '../types/auth';
import { ApiError, TOKEN_STORAGE_KEY } from './authService';

const API_BASE = (import.meta.env.VITE_API_URL || '/api/abipesca').replace(/\/+$/, '');

/** Form fields of the alert editor that can receive server errors. */
export type AlertField =
  | 'kind'
  | 'message'
  | 'icon'
  | 'color'
  | 'articleId'
  | 'externalUrl'
  | 'categoryId';

/** Server/client errors grouped by alert form field ('general' when no field matches). */
export type AlertFieldErrors = Partial<Record<AlertField | 'general', string[]>>;

/**
 * Maps the plain (Portuguese) validator messages of the backend to the form field they refer to.
 * Order matters: the most specific patterns come first.
 */
const FIELD_PATTERNS: Array<[AlertField, RegExp]> = [
  ['categoryId', /categoria/i],
  ['externalUrl', /\b(link|url|https)\b/i],
  ['articleId', /not[ií]cia/i],
  ['icon', /[ií]cone/i],
  ['color', /\bcor\b/i],
  ['kind', /\btipo\b/i],
  ['message', /mensagem/i],
];

/** Error thrown by AlertService: ApiError (status + message) plus errors grouped by field. */
export class AlertApiError extends ApiError {
  fieldErrors: AlertFieldErrors;

  constructor(message: string, status: number, erros: string[] = []) {
    super(message, status, erros);
    this.name = 'AlertApiError';
    this.fieldErrors = AlertApiError.groupByField(erros.length > 0 ? erros : message ? [message] : []);
  }

  /** Groups server messages by the form field they refer to. */
  static groupByField(messages: string[]): AlertFieldErrors {
    const result: AlertFieldErrors = {};
    for (const msg of messages) {
      const match = FIELD_PATTERNS.find(([, re]) => re.test(msg));
      const key: AlertField | 'general' = match ? match[0] : 'general';
      (result[key] ??= []).push(msg);
    }
    return result;
  }
}

interface AlertServiceConfig {
  onUnauthorized?: () => void;
}

const isErrorBody = (value: unknown): value is ApiErrorBody =>
  typeof value === 'object' && value !== null && ('mensagem' in value || 'erros' in value);

/** Alert Service — editor calls to the alerts routes of the Abipesca API (/news/alerts) using fetch. */
class AlertService {
  private config: AlertServiceConfig;

  constructor(config: AlertServiceConfig = {}) {
    this.config = config;
  }

  /** Registers the callback run on HTTP 401 (session expired). */
  setOnUnauthorized(callback: (() => void) | undefined): void {
    this.config.onUnauthorized = callback;
  }

  private getHeaders(auth: boolean): HeadersInit {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (response.status === 401) {
      this.config.onUnauthorized?.();
    }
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
          } else if (typeof parsed === 'string') {
            message = parsed;
          }
        } catch {
          message = text;
        }
      }
      throw new AlertApiError(message || `HTTP ${response.status}`, response.status, erros);
    }
    if (response.status === 204) return undefined as T;
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  private async request<T>(path: string, method: string, body?: unknown): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: this.getHeaders(true),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return this.handleResponse<T>(response);
  }

  /** Paged list, newest first (includes pending alerts). */
  listAlerts(params: AlertSearchParams = {}): Promise<PagedResult<AlertInfo>> {
    const query = new URLSearchParams({
      page: String(params.page ?? 1),
      pageSize: String(params.pageSize ?? 20),
    });
    if (params.categoryId != null) query.set('categoryId', String(params.categoryId));
    return this.request<PagedResult<AlertInfo>>(`/news/alerts?${query.toString()}`, 'GET');
  }

  /** Gets an alert by id. */
  getAlert(alertId: number): Promise<AlertInfo> {
    return this.request<AlertInfo>(`/news/alerts/${alertId}`, 'GET');
  }

  /** Creates an alert (published immediately). */
  createAlert(data: AlertInsertInfo): Promise<AlertInfo> {
    return this.request<AlertInfo>('/news/alerts', 'POST', data);
  }

  /** Updates an alert (a published alert is not re-sent). */
  updateAlert(alertId: number, data: AlertInsertInfo): Promise<AlertInfo> {
    return this.request<AlertInfo>(`/news/alerts/${alertId}`, 'PUT', data);
  }

  /** Deletes an alert. */
  deleteAlert(alertId: number): Promise<void> {
    return this.request<void>(`/news/alerts/${alertId}`, 'DELETE');
  }
}

export const alertService = new AlertService();
export default AlertService;
