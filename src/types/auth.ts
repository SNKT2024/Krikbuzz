export const USER_ROLES = ["fan", "admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface UserRecord extends PublicUser {
  passwordHash: string;
  updatedAt: string;
}

export interface AccessTokenPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  type: "access";
  jti: string;
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload {
  sub: string;
  role: UserRole;
  type: "refresh";
  jti: string;
  iat?: number;
  exp?: number;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export interface SignupRequest {
  email: string;
  password: string;
  name: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}
