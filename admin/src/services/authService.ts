import type {
  ApiErrorBody,
  AuthResult,
  ChangePasswordInfo,
  LoginInfo,
  PagedResult,
  ProfileUpdateInfo,
  RegisterInfo,
  ResetPasswordInfo,
  RoleInfo,
  RoleInsertInfo,
  UserInfo,
  UserSearchParams,
  UserUpdateInfo,
} from '../types/auth';

export const API_BASE = (import.meta.env.VITE_API_URL || '/api/abipesca').replace(/\/+$/, '');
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

/** Auth Service — all calls to the Abipesca API (auth, users, roles) using fetch. */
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

  // --- Auth ---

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

  // --- Users (admin) ---

  /** GET /users?search=&page=&pageSize= */
  searchUsers(params: UserSearchParams = {}): Promise<PagedResult<UserInfo>> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    query.set('page', String(params.page ?? 1));
    query.set('pageSize', String(params.pageSize ?? 20));
    return this.request<PagedResult<UserInfo>>(`/users?${query.toString()}`, 'GET', true);
  }

  /** GET /users/{id} */
  getUser(userId: number): Promise<UserInfo> {
    return this.request<UserInfo>(`/users/${userId}`, 'GET', true);
  }

  /** PUT /users/{id} */
  updateUser(userId: number, data: UserUpdateInfo): Promise<UserInfo> {
    return this.request<UserInfo>(`/users/${userId}`, 'PUT', true, data);
  }

  // --- Roles ---

  /** GET /roles */
  listRoles(): Promise<RoleInfo[]> {
    return this.request<RoleInfo[]>('/roles', 'GET', true);
  }

  /** POST /roles */
  createRole(data: RoleInsertInfo): Promise<RoleInfo> {
    return this.request<RoleInfo>('/roles', 'POST', true, data);
  }

  /** PUT /roles/{id} */
  updateRole(roleId: number, data: RoleInsertInfo): Promise<RoleInfo> {
    return this.request<RoleInfo>(`/roles/${roleId}`, 'PUT', true, data);
  }

  /** DELETE /roles/{id} (204) */
  deleteRole(roleId: number): Promise<void> {
    return this.request<void>(`/roles/${roleId}`, 'DELETE', true);
  }
}

export const authService = new AuthService();
export default AuthService;
