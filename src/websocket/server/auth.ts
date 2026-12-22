import {
  extractBearerToken,
  parseCookieHeader,
  verifyAccessToken,
} from "@/server/lib/jwt";
import { isTokenRevoked } from "@/server/lib/token-revocation";
import { ACCESS_TOKEN_COOKIE } from "@/shared/constants/auth";
import type { AccessTokenPayload, UserRole } from "@/types";

export interface SocketLike {
  handshake: {
    auth?: Record<string, unknown>;
    headers: {
      authorization?: string;
      cookie?: string;
    };
  };
  data: {
    user?: AccessTokenPayload;
    [key: string]: unknown;
  };
}

export type SocketNext = (err?: Error) => void;

/**
 * Future-ready Socket.io authentication middleware.
 * Accepts JWT from:
 *   1. socket.handshake.auth.token
 *   2. Authorization: Bearer <token> header
 *   3. HTTP-only cookie (`krikbuzz_access_token`)
 * Also checks the Redis token denylist for revoked tokens.
 */
export function createSocketAuthMiddleware(allowedRoles?: readonly UserRole[]) {
  return async (socket: SocketLike, next: SocketNext): Promise<void> => {
    const authToken =
      typeof socket.handshake.auth?.token === "string"
        ? socket.handshake.auth.token
        : null;
    const bearerToken = extractBearerToken(
      socket.handshake.headers.authorization,
    );
    const cookieToken =
      parseCookieHeader(socket.handshake.headers.cookie)[ACCESS_TOKEN_COOKIE] ??
      null;

    const token = authToken ?? bearerToken ?? cookieToken;
    if (!token) {
      return next(new Error("UNAUTHORIZED: Missing access token"));
    }

    try {
      const payload = await verifyAccessToken(token);
      if (await isTokenRevoked(payload.jti)) {
        return next(new Error("UNAUTHORIZED: Token has been revoked"));
      }
      if (allowedRoles && !allowedRoles.includes(payload.role)) {
        return next(new Error("FORBIDDEN: Insufficient role"));
      }
      socket.data.user = payload;
      return next();
    } catch {
      return next(new Error("UNAUTHORIZED: Invalid or expired token"));
    }
  };
}
