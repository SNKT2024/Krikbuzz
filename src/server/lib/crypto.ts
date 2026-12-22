import bcrypt from "bcryptjs";
import { serverEnv } from "@/server/lib/env";

const encoder = new TextEncoder();

export async function hashPassword(password: string): Promise<string> {
  const rounds =
    Number.isFinite(serverEnv.bcryptRounds) && serverEnv.bcryptRounds >= 10
      ? serverEnv.bcryptRounds
      : 12;
  return bcrypt.hash(password, rounds);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * SHA-256 hex digest using Web Crypto API (compatible with Node and Edge runtimes).
 * Used for hashing refresh tokens before storing in Redis/DB.
 */
export async function hashToken(token: string): Promise<string> {
  const data = encoder.encode(token);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Constant-time string comparison to prevent timing side-channel attacks.
 */
export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}
