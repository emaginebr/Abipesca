/** Auth Types — contract of the Abipesca API (/auth, /users, /roles). */

/** Authenticated user / user managed by admins */
export interface UserInfo {
  userId: number;
  name: string;
  email: string;
  isAdmin: boolean;
  isActive: boolean;
  /** Role slugs */
  roles: string[];
  createdAt: string;
  updatedAt: string;
}

/** Result of login */
export interface AuthResult {
  token: string;
  expiresAt: string;
  user: UserInfo;
}

/** Role (papel) */
export interface RoleInfo {
  roleId: number;
  slug: string;
  name: string;
}

/** Generic paged result */
export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

/** Error body returned by the API on failure */
export interface ApiErrorBody {
  sucesso: boolean;
  mensagem: string | null;
  erros: string[] | null;
}

// DTOs

/** Login request */
export interface LoginInfo {
  email: string;
  password: string;
}

/** Update own profile */
export interface ProfileUpdateInfo {
  name: string;
}

/** Change own password */
export interface ChangePasswordInfo {
  currentPassword: string;
  newPassword: string;
}

/** Reset password with emailed token */
export interface ResetPasswordInfo {
  token: string;
  newPassword: string;
}

/** Admin creation of a user (POST /users) */
export interface UserCreateInfo {
  name: string;
  email: string;
  password: string;
  isAdmin: boolean;
  isActive: boolean;
  roles: string[];
}

/** Admin update of a user */
export interface UserUpdateInfo {
  name: string;
  email: string;
  isAdmin: boolean;
  isActive: boolean;
  roles: string[];
}

/** Admin user search parameters */
export interface UserSearchParams {
  search?: string;
  page?: number;
  pageSize?: number;
}

/** Role create/update */
export interface RoleInsertInfo {
  slug: string;
  name: string;
}
