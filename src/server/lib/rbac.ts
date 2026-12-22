import { NextResponse, type NextRequest } from "next/server";
import {
  extractAccessTokenFromHeaders,
  verifyAccessToken,
} from "@/server/lib/jwt";
import { isTokenRevoked } from "@/server/lib/token-revocation";
import type { AccessTokenPayload, ApiErrorResponse, UserRole } from "@/types";

export interface AuthenticatedContext {
  user: AccessTokenPayload;
  token: string;
}

export async function authenticateRequest(
  request: NextRequest,
): Promise<AuthenticatedContext | null> {
  const token = extractAccessTokenFromHeaders(request.headers);
  if (!token) {
    return null;
  }

  try {
    const payload = await verifyAccessToken(token);
    if (await isTokenRevoked(payload.jti)) {
      return null;
    }
    return { user: payload, token };
  } catch {
    return null;
  }
}

export function withRole<TContext = unknown>(
  allowedRoles: readonly UserRole[],
  handler: (
    request: NextRequest,
    auth: AuthenticatedContext,
    context: TContext,
  ) => Promise<NextResponse>,
) {
  return async (
    request: NextRequest,
    context: TContext,
  ): Promise<NextResponse> => {
    const auth = await authenticateRequest(request);
    if (!auth) {
      return NextResponse.json<ApiErrorResponse>(
        { error: "Unauthorized", code: "UNAUTHORIZED" },
        { status: 401 },
      );
    }

    if (!allowedRoles.includes(auth.user.role)) {
      return NextResponse.json<ApiErrorResponse>(
        { error: "Forbidden: insufficient role", code: "FORBIDDEN" },
        { status: 403 },
      );
    }

    return handler(request, auth, context);
  };
}
