import {
  hashPassword,
  hashToken,
  timingSafeEqualHex,
  verifyPassword,
} from "@/server/lib/crypto";
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "@/server/lib/jwt";
import {
  deleteRefreshToken,
  getStoredRefreshToken,
  isTokenRevoked,
  revokeToken,
  storeRefreshToken,
} from "@/server/lib/token-revocation";
import {
  toPublicUser,
  userRepository,
} from "@/server/repositories/user.repository";
import type { LoginInput, SignupInput } from "@/shared/validation/auth";
import type { PublicUser } from "@/types";

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export interface IssuedSession {
  user: PublicUser;
  accessToken: string;
  accessTokenMaxAge: number;
  refreshToken: string;
  refreshTokenMaxAge: number;
}

async function issueSessionForUser(user: PublicUser): Promise<IssuedSession> {
  const access = await signAccessToken(user);
  const refresh = await signRefreshToken(user);
  const refreshHash = await hashToken(refresh.token);

  await storeRefreshToken(
    refresh.payload.jti,
    user.id,
    refreshHash,
    refresh.expiresInSeconds,
  );

  return {
    user,
    accessToken: access.token,
    accessTokenMaxAge: access.expiresInSeconds,
    refreshToken: refresh.token,
    refreshTokenMaxAge: refresh.expiresInSeconds,
  };
}

export async function registerUser(input: SignupInput): Promise<PublicUser> {
  const existing = await userRepository.findByEmail(input.email);
  if (existing) {
    throw new AuthError(
      "An account with this email already exists",
      409,
      "EMAIL_ALREADY_EXISTS",
    );
  }

  const passwordHash = await hashPassword(input.password);

  try {
    // Public signup always assigns the least-privileged "fan" role.
    const created = await userRepository.create({
      email: input.email,
      name: input.name,
      passwordHash,
      role: "fan",
    });
    return toPublicUser(created);
  } catch (error) {
    if (error instanceof Error && error.message === "DUPLICATE_EMAIL") {
      throw new AuthError(
        "An account with this email already exists",
        409,
        "EMAIL_ALREADY_EXISTS",
      );
    }
    throw error;
  }
}

export async function loginUser(input: LoginInput): Promise<IssuedSession> {
  const user = await userRepository.findByEmail(input.email);
  if (!user) {
    throw new AuthError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS",
    );
  }

  const isValid = await verifyPassword(input.password, user.passwordHash);
  if (!isValid) {
    throw new AuthError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS",
    );
  }

  return issueSessionForUser(toPublicUser(user));
}

export async function refreshSession(
  refreshToken: string,
): Promise<IssuedSession> {
  let payload;
  try {
    payload = await verifyRefreshToken(refreshToken);
  } catch {
    throw new AuthError(
      "Invalid or expired refresh token",
      401,
      "INVALID_REFRESH_TOKEN",
    );
  }

  if (await isTokenRevoked(payload.jti)) {
    throw new AuthError(
      "Refresh token has been revoked",
      401,
      "TOKEN_REVOKED",
    );
  }

  const stored = await getStoredRefreshToken(payload.jti);
  if (!stored || stored.userId !== payload.sub) {
    throw new AuthError(
      "Refresh token not recognized",
      401,
      "INVALID_REFRESH_TOKEN",
    );
  }

  const incomingHash = await hashToken(refreshToken);
  if (!timingSafeEqualHex(incomingHash, stored.tokenHash)) {
    // Potential token reuse attack: revoke immediately.
    await revokeToken(payload.jti, payload.exp);
    await deleteRefreshToken(payload.jti);
    throw new AuthError(
      "Refresh token mismatch",
      401,
      "TOKEN_REUSE_DETECTED",
    );
  }

  const user = await userRepository.findById(payload.sub);
  if (!user) {
    await revokeToken(payload.jti, payload.exp);
    await deleteRefreshToken(payload.jti);
    throw new AuthError("User not found", 401, "USER_NOT_FOUND");
  }

  // Rotate refresh token: revoke the old one before issuing a new pair.
  await revokeToken(payload.jti, payload.exp);
  await deleteRefreshToken(payload.jti);

  return issueSessionForUser(toPublicUser(user));
}

export async function logoutUser(params: {
  accessToken?: string | null;
  refreshToken?: string | null;
}): Promise<void> {
  if (params.accessToken) {
    try {
      const payload = await verifyAccessToken(params.accessToken);
      await revokeToken(payload.jti, payload.exp);
    } catch {
      // Ignore invalid/expired token on logout
    }
  }

  if (params.refreshToken) {
    try {
      const payload = await verifyRefreshToken(params.refreshToken);
      await revokeToken(payload.jti, payload.exp);
      await deleteRefreshToken(payload.jti);
    } catch {
      // Ignore invalid/expired token on logout
    }
  }
}
