import { kvStore } from "@/server/lib/redis";

const DENYLIST_PREFIX = "auth:denylist:jti:";
const REFRESH_PREFIX = "auth:refresh:jti:";

function remainingTtlSeconds(exp?: number): number {
  if (!exp) {
    return 900;
  }
  const now = Math.floor(Date.now() / 1000);
  return Math.max(1, exp - now);
}

/**
 * Adds a JWT's unique ID (jti) to the Redis denylist with a TTL matching
 * the token's remaining lifetime so expired entries are evicted automatically.
 */
export async function revokeToken(jti: string, exp?: number): Promise<void> {
  const ttl = remainingTtlSeconds(exp);
  await kvStore.setWithTtl(`${DENYLIST_PREFIX}${jti}`, "revoked", ttl);
}

export async function isTokenRevoked(jti: string): Promise<boolean> {
  return kvStore.exists(`${DENYLIST_PREFIX}${jti}`);
}

export interface StoredRefreshRecord {
  userId: string;
  tokenHash: string;
}

export async function storeRefreshToken(
  jti: string,
  userId: string,
  tokenHash: string,
  ttlSeconds: number,
): Promise<void> {
  const record: StoredRefreshRecord = { userId, tokenHash };
  await kvStore.setWithTtl(
    `${REFRESH_PREFIX}${jti}`,
    JSON.stringify(record),
    ttlSeconds,
  );
}

export async function getStoredRefreshToken(
  jti: string,
): Promise<StoredRefreshRecord | null> {
  const raw = await kvStore.get(`${REFRESH_PREFIX}${jti}`);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as StoredRefreshRecord;
  } catch {
    return null;
  }
}

export async function deleteRefreshToken(jti: string): Promise<void> {
  await kvStore.del(`${REFRESH_PREFIX}${jti}`);
}
