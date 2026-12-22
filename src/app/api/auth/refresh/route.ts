import { NextResponse, type NextRequest } from "next/server";
import { clearAuthCookies, setAuthCookies } from "@/server/lib/cookies";
import { AuthError, refreshSession } from "@/server/services/auth.service";
import { REFRESH_TOKEN_COOKIE } from "@/shared/constants/auth";
import type { ApiErrorResponse, AuthResponse } from "@/types";

export async function POST(
  request: NextRequest,
): Promise<NextResponse<AuthResponse | ApiErrorResponse>> {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  if (!refreshToken) {
    return NextResponse.json(
      { error: "Refresh token is required", code: "MISSING_REFRESH_TOKEN" },
      { status: 401 },
    );
  }

  try {
    const session = await refreshSession(refreshToken);
    const response = NextResponse.json<AuthResponse>(
      {
        token: session.accessToken,
        user: session.user,
      },
      { status: 200 },
    );

    setAuthCookies(response, {
      accessToken: session.accessToken,
      accessTokenMaxAge: session.accessTokenMaxAge,
      refreshToken: session.refreshToken,
      refreshTokenMaxAge: session.refreshTokenMaxAge,
    });

    return response;
  } catch (error) {
    const response =
      error instanceof AuthError
        ? NextResponse.json<ApiErrorResponse>(
            { error: error.message, code: error.code },
            { status: error.statusCode },
          )
        : NextResponse.json<ApiErrorResponse>(
            { error: "Internal server error", code: "INTERNAL_ERROR" },
            { status: 500 },
          );

    if (error instanceof AuthError) {
      clearAuthCookies(response);
    }
    return response;
  }
}
