import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_HEADERS,
  getRequiredRolesForPath,
  isPublicPath,
} from "@/shared/constants/auth";
import {
  extractAccessTokenFromHeaders,
  verifyAccessToken,
} from "@/server/lib/jwt";
import type { ApiErrorResponse } from "@/types";

/**
 * Global RBAC proxy (Next.js 16 replacement for middleware.ts).
 * Runs on every matched request to verify JWT access tokens and enforce
 * role-based access rules ("fan" and "admin").
 *
 * Note: For full Redis denylist revocation verification on Node routes,
 * combine with `withRole()` in `src/server/lib/rbac.ts`.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const requiredRoles = getRequiredRolesForPath(pathname);
  if (!requiredRoles) {
    return NextResponse.next();
  }

  const token = extractAccessTokenFromHeaders(request.headers);
  if (!token) {
    return NextResponse.json<ApiErrorResponse>(
      { error: "Authentication required", code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }

  try {
    const payload = await verifyAccessToken(token);

    if (!requiredRoles.includes(payload.role)) {
      return NextResponse.json<ApiErrorResponse>(
        { error: "Forbidden: insufficient role", code: "FORBIDDEN" },
        { status: 403 },
      );
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(AUTH_HEADERS.USER_ID, payload.sub);
    requestHeaders.set(AUTH_HEADERS.USER_EMAIL, payload.email);
    requestHeaders.set(AUTH_HEADERS.USER_ROLE, payload.role);
    requestHeaders.set(AUTH_HEADERS.TOKEN_JTI, payload.jti);

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  } catch {
    return NextResponse.json<ApiErrorResponse>(
      { error: "Invalid or expired token", code: "INVALID_TOKEN" },
      { status: 401 },
    );
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
