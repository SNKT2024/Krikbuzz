import { SignJWT, jwtVerify } from "jose";
import {
  ACCESS_TOKEN_COOKIE,
  parseDurationToSeconds,
} from "@/shared/constants/auth";
import { serverEnv } from "@/server/lib/env";
import type {
  AccessTokenPayload,
  PublicUser,
  RefreshTokenPayload,
  UserRole,
} from "@/types";

const encoder = new TextEncoder();

function getAccessSecret(): Uint8Array {
  return encoder.encode(serverEnv.jwtAccessSecret);
}

function getRefreshSecret(): Uint8Array {
  return encoder.encode(serverEnv.jwtRefreshSecret);
}

export interface SignedTokenResult<T> {
  token: string;
  payload: T;
  expiresInSeconds: number;
}

export async function signAccessToken(
  user: Pick<PublicUser, "id" | "email" | "name" | "role">,
): Promise<SignedTokenResult<AccessTokenPayload>> {
  const jti = crypto.randomUUID();
  const expiresInSeconds = parseDurationToSeconds(
    serverEnv.jwtAccessExpiresIn,
  );
  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresInSeconds;

  const token = await new SignJWT({
    email: user.email,
    name: user.name,
    role: user.role,
    type: "access",
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setJti(jti)
    .setIssuedAt(now)
    .setExpirationTime(exp)
    .sign(getAccessSecret());

  return {
    token,
    expiresInSeconds,
    payload: {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      type: "access",
      jti,
      iat: now,
      exp,
    },
  };
}

export async function signRefreshToken(
  user: Pick<PublicUser, "id" | "role">,
): Promise<SignedTokenResult<RefreshTokenPayload>> {
  const jti = crypto.randomUUID();
  const expiresInSeconds = parseDurationToSeconds(
    serverEnv.jwtRefreshExpiresIn,
  );
  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresInSeconds;

  const token = await new SignJWT({
    role: user.role,
    type: "refresh",
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setJti(jti)
    .setIssuedAt(now)
    .setExpirationTime(exp)
    .sign(getRefreshSecret());

  return {
    token,
    expiresInSeconds,
    payload: {
      sub: user.id,
      role: user.role,
      type: "refresh",
      jti,
      iat: now,
      exp,
    },
  };
}

export async function verifyAccessToken(
  token: string,
): Promise<AccessTokenPayload> {
  const { payload } = await jwtVerify(token, getAccessSecret(), {
    algorithms: ["HS256"],
  });

  if (
    payload.type !== "access" ||
    typeof payload.sub !== "string" ||
    typeof payload.jti !== "string" ||
    typeof payload.email !== "string" ||
    typeof payload.name !== "string" ||
    (payload.role !== "fan" && payload.role !== "admin")
  ) {
    throw new Error("Invalid access token payload");
  }

  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name,
    role: payload.role as UserRole,
    type: "access",
    jti: payload.jti,
    iat: payload.iat,
    exp: payload.exp,
  };
}

export async function verifyRefreshToken(
  token: string,
): Promise<RefreshTokenPayload> {
  const { payload } = await jwtVerify(token, getRefreshSecret(), {
    algorithms: ["HS256"],
  });

  if (
    payload.type !== "refresh" ||
    typeof payload.sub !== "string" ||
    typeof payload.jti !== "string" ||
    (payload.role !== "fan" && payload.role !== "admin")
  ) {
    throw new Error("Invalid refresh token payload");
  }

  return {
    sub: payload.sub,
    role: payload.role as UserRole,
    type: "refresh",
    jti: payload.jti,
    iat: payload.iat,
    exp: payload.exp,
  };
}

export function extractBearerToken(
  authorizationHeader: string | null | undefined,
): string | null {
  if (!authorizationHeader) {
    return null;
  }
  const [scheme, token] = authorizationHeader.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== "bearer" || !token) {
    return null;
  }
  return token;
}

export function parseCookieHeader(
  cookieHeader: string | null | undefined,
): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }
  const cookies: Record<string, string> = {};
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(val);
    }
  }
  return cookies;
}

/**
 * Extracts an access token from either the Authorization Bearer header
 * or the HTTP-only access token cookie.
 */
export function extractAccessTokenFromHeaders(headers: {
  get(name: string): string | null;
}): string | null {
  const bearer = extractBearerToken(headers.get("authorization"));
  if (bearer) {
    return bearer;
  }
  const cookies = parseCookieHeader(headers.get("cookie"));
  return cookies[ACCESS_TOKEN_COOKIE] ?? null;
}
