import type {
  ApiErrorBody,
  AuthResult,
  ChangePasswordInfo,
  LoginInfo,
  ProfileUpdateInfo,
  RegisterInfo,
  ResetPasswordInfo,
  UserInfo,
} from '../types/auth';

export const API_BASE = (import.meta.env.VITE_API_URL || '/api/abipesca').replace(/\/+$/, '');

/**
 * localStorage key of the JWT. The session is shared with the backoffice (same origin, same key):
 * changing this key requires changing it in backoffice/src/Services/authService.ts too.
 */
export const TOKEN_STORAGE_KEY = 'abipesca_token';

/** Error thrown by AuthService carrying the HTTP status and server message. */
export class ApiError extends Error {
  status: number;
  erros: string[];

  constructor(message: string, status: number, erros: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.erros = erros;
  }
}

interface AuthServiceConfig {
  onUnauthorized?: () => void;
}

const isErrorBody = (value: unknown): value is ApiErrorBody =>
  typeof value === 'object' && value !== null && ('mensagem' in value || 'erros' in value);

/** Auth Service — calls to the Abipesca API /auth routes using fetch (own copy for the app). */
class AuthService {
  private config: AuthServiceConfig;

  constructor(config: AuthServiceConfig = {}) {
    this.config = config;
  }

  /** Register the callback invoked on 401 for authenticated requests. */
  setOnUnauthorized(callback: (() => void) | undefined): void {
    this.config.onUnauthorized = callback;
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  setToken(token: string | null): void {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  }

  private getHeaders(auth: boolean): HeadersInit {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = this.getToken();
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }

  private async handleResponse<T>(response: Response, auth: boolean): Promise<T> {
    if (response.status === 401 && auth) {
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
      throw new ApiError(message || `HTTP ${response.status}`, response.status, erros);
    }
    if (response.status === 204) return undefined as T;
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  private async request<T>(path: string, method: string, auth: boolean, body?: unknown): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: this.getHeaders(auth),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return this.handleResponse<T>(response, auth);
  }

  /** POST /auth/login */
  login(data: LoginInfo): Promise<AuthResult> {
    return this.request<AuthResult>('/auth/login', 'POST', false, data);
  }

  /** POST /auth/register */
  register(data: RegisterInfo): Promise<AuthResult> {
    return this.request<AuthResult>('/auth/register', 'POST', false, data);
  }

  /** GET /auth/me */
  getMe(): Promise<UserInfo> {
    return this.request<UserInfo>('/auth/me', 'GET', true);
  }

  /** PUT /auth/me */
  updateMe(data: ProfileUpdateInfo): Promise<UserInfo> {
    return this.request<UserInfo>('/auth/me', 'PUT', true, data);
  }

  /** POST /auth/change-password (204) */
  changePassword(data: ChangePasswordInfo): Promise<void> {
    return this.request<void>('/auth/change-password', 'POST', true, data);
  }

  /** POST /auth/forgot-password (always 204) */
  forgotPassword(email: string): Promise<void> {
    return this.request<void>('/auth/forgot-password', 'POST', false, { email });
  }

  /** POST /auth/reset-password (204) */
  resetPassword(data: ResetPasswordInfo): Promise<void> {
    return this.request<void>('/auth/reset-password', 'POST', false, data);
  }
}

export const authService = new AuthService();
export default AuthService;
