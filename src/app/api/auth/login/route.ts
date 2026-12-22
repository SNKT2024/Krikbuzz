import { NextResponse, type NextRequest } from "next/server";
import { setAuthCookies } from "@/server/lib/cookies";
import { AuthError, loginUser } from "@/server/services/auth.service";
import { loginSchema } from "@/shared/validation/auth";
import type { ApiErrorResponse, AuthResponse } from "@/types";

export async function POST(
  request: NextRequest,
): Promise<NextResponse<AuthResponse | ApiErrorResponse>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body", code: "INVALID_JSON" },
      { status: 400 },
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Validation failed",
        code: "VALIDATION_ERROR",
      },
      { status: 400 },
    );
  }

  try {
    const session = await loginUser(parsed.data);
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
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode },
      );
    }
    console.error("[auth/login] Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal server error", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
