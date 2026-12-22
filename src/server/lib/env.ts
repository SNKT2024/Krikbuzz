import {
  DEFAULT_ACCESS_TOKEN_TTL,
  DEFAULT_REFRESH_TOKEN_TTL,
} from "@/shared/constants/auth";

export const serverEnv = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProduction: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT ?? 3000),
  wsPort: Number(process.env.WS_PORT ?? 3001),
  databaseUrl: process.env.DATABASE_URL ?? "",
  apiSecret: process.env.API_SECRET ?? "",
  redisUrl: process.env.REDIS_URL ?? "redis://127.0.0.1:6379",
  redisRequired: process.env.REDIS_REQUIRED === "true",
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET ??
    "dev-access-secret-change-this-in-production-32chars",
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ??
    "dev-refresh-secret-change-this-in-production-32chars",
  jwtAccessExpiresIn:
    process.env.JWT_ACCESS_EXPIRES_IN ?? DEFAULT_ACCESS_TOKEN_TTL,
  jwtRefreshExpiresIn:
    process.env.JWT_REFRESH_EXPIRES_IN ?? DEFAULT_REFRESH_TOKEN_TTL,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 12),
  cookieSecure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === "true"
      : process.env.NODE_ENV === "production",
} as const;
