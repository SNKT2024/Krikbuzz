import type { NextResponse } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from "@/shared/constants/auth";
import { serverEnv } from "@/server/lib/env";

export function setAuthCookies(
  response: NextResponse,
  params: {
    accessToken: string;
    accessTokenMaxAge: number;
    refreshToken: string;
    refreshTokenMaxAge: number;
  },
): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, params.accessToken, {
    httpOnly: true,
    secure: serverEnv.cookieSecure,
    sameSite: "lax",
    path: "/",
    maxAge: params.accessTokenMaxAge,
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, params.refreshToken, {
    httpOnly: true,
    secure: serverEnv.cookieSecure,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: params.refreshTokenMaxAge,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: serverEnv.cookieSecure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: serverEnv.cookieSecure,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 0,
  });
}
