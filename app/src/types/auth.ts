/**
 * Auth Types — contract of the Abipesca API (/auth) used by the Conecta app.
 * Own copy of the backoffice's types (the app imports nothing from backoffice/).
 */

/** Authenticated user */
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

/** Result of login / register */
export interface AuthResult {
  token: string;
  expiresAt: string;
  user: UserInfo;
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

/** Register request */
export interface RegisterInfo {
  name: string;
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
