import type { UserRole } from "@/types";

export const ACCESS_TOKEN_COOKIE = "krikbuzz_access_token";
export const REFRESH_TOKEN_COOKIE = "krikbuzz_refresh_token";

export const DEFAULT_ACCESS_TOKEN_TTL = "15m";
export const DEFAULT_REFRESH_TOKEN_TTL = "7d";

export const AUTH_HEADERS = {
  USER_ID: "x-user-id",
  USER_EMAIL: "x-user-email",
  USER_ROLE: "x-user-role",
  TOKEN_JTI: "x-token-jti",
} as const;

export const PUBLIC_PATHS = [
  "/",
  "/login",
  "/signup",
  "/matches",
  "/api/health",
  "/api/matches",
  "/api/auth/signup",
  "/api/auth/login",
  "/api/auth/refresh",
  "/api/auth/logout",
] as const;

export const ROLE_ROUTE_RULES: Array<{
  prefix: string;
  roles: readonly UserRole[];
}> = [
  { prefix: "/api/admin", roles: ["admin"] },
  { prefix: "/admin", roles: ["admin"] },
  { prefix: "/api/auth/me", roles: ["fan", "admin"] },
  { prefix: "/api/protected", roles: ["fan", "admin"] },
];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)),
  );
}

export function getRequiredRolesForPath(
  pathname: string,
): readonly UserRole[] | null {
  for (const rule of ROLE_ROUTE_RULES) {
    if (pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)) {
      return rule.roles;
    }
  }
  return null;
}

export function parseDurationToSeconds(duration: string): number {
  const trimmed = duration.trim();
  const match = /^(\d+)([smhd])$/.exec(trimmed);
  if (!match) {
    return 900; // fallback 15m
  }
  const value = Number(match[1]);
  const unit = match[2];
  switch (unit) {
    case "s":
      return value;
    case "m":
      return value * 60;
    case "h":
      return value * 3600;
    case "d":
      return value * 86400;
    default:
      return 900;
  }
}
