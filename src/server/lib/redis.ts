import Redis from "ioredis";
import { serverEnv } from "@/server/lib/env";

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const globalForRedis = globalThis as typeof globalThis & {
  __krikbuzzRedis?: Redis | null;
  __krikbuzzRedisWarned?: boolean;
  __krikbuzzMemoryKv?: Map<string, MemoryEntry>;
};

function getMemoryStore(): Map<string, MemoryEntry> {
  if (!globalForRedis.__krikbuzzMemoryKv) {
    globalForRedis.__krikbuzzMemoryKv = new Map<string, MemoryEntry>();
  }
  return globalForRedis.__krikbuzzMemoryKv;
}

function getRedisClient(): Redis {
  if (!globalForRedis.__krikbuzzRedis) {
    const client = new Redis(serverEnv.redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy(times) {
        if (times > 1) return null;
        return 100;
      },
    });

    client.on("error", () => {
      if (!globalForRedis.__krikbuzzRedisWarned) {
        globalForRedis.__krikbuzzRedisWarned = true;
        console.warn(
          "[redis] Unable to reach Redis; using in-memory TTL fallback for token store.",
        );
      }
    });

    globalForRedis.__krikbuzzRedis = client;
  }

  return globalForRedis.__krikbuzzRedis;
}

async function withRedis<T>(
  operation: (client: Redis) => Promise<T>,
  fallback: () => T,
): Promise<T> {
  const client = getRedisClient();
  try {
    if (client.status === "wait") {
      await client.connect();
    }
    if (client.status !== "ready") {
      throw new Error("Redis client not ready");
    }
    return await operation(client);
  } catch (error) {
    if (serverEnv.redisRequired) {
      throw error;
    }
    return fallback();
  }
}

export const kvStore = {
  async setWithTtl(
    key: string,
    value: string,
    ttlSeconds: number,
  ): Promise<void> {
    const safeTtl = Math.max(1, Math.floor(ttlSeconds));
    await withRedis(
      async (client) => {
        await client.setex(key, safeTtl, value);
      },
      () => {
        getMemoryStore().set(key, {
          value,
          expiresAt: Date.now() + safeTtl * 1000,
        });
      },
    );
  },

  async get(key: string): Promise<string | null> {
    return withRedis(
      (client) => client.get(key),
      () => {
        const store = getMemoryStore();
        const entry = store.get(key);
        if (!entry) return null;
        if (Date.now() >= entry.expiresAt) {
          store.delete(key);
          return null;
        }
        return entry.value;
      },
    );
  },

  async exists(key: string): Promise<boolean> {
    return withRedis(
      async (client) => (await client.exists(key)) === 1,
      () => {
        const store = getMemoryStore();
        const entry = store.get(key);
        if (!entry) return false;
        if (Date.now() >= entry.expiresAt) {
          store.delete(key);
          return false;
        }
        return true;
      },
    );
  },

  async del(key: string): Promise<void> {
    await withRedis(
      async (client) => {
        await client.del(key);
      },
      () => {
        getMemoryStore().delete(key);
      },
    );
  },
};
