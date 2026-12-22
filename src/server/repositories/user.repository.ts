import type { PublicUser, UserRecord, UserRole } from "@/types";

export interface CreateUserInput {
  email: string;
  name: string;
  passwordHash: string;
  role?: UserRole;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(input: CreateUserInput): Promise<UserRecord>;
}

const globalForUsers = globalThis as typeof globalThis & {
  __krikbuzzUsers?: Map<string, UserRecord>;
  __krikbuzzUsersByEmail?: Map<string, string>;
};

function getUsersMap(): Map<string, UserRecord> {
  if (!globalForUsers.__krikbuzzUsers) {
    globalForUsers.__krikbuzzUsers = new Map<string, UserRecord>();
  }
  return globalForUsers.__krikbuzzUsers;
}

function getEmailIndex(): Map<string, string> {
  if (!globalForUsers.__krikbuzzUsersByEmail) {
    globalForUsers.__krikbuzzUsersByEmail = new Map<string, string>();
  }
  return globalForUsers.__krikbuzzUsersByEmail;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/**
 * In-memory UserRepository persisted on globalThis for local development.
 * Replace this implementation with a PostgreSQL/Prisma repository using DATABASE_URL.
 */
export const userRepository: UserRepository = {
  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const id = getEmailIndex().get(normalizedEmail);
    if (!id) return null;
    return getUsersMap().get(id) ?? null;
  },

  async findById(id: string): Promise<UserRecord | null> {
    return getUsersMap().get(id) ?? null;
  },

  async create(input: CreateUserInput): Promise<UserRecord> {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (getEmailIndex().has(normalizedEmail)) {
      throw new Error("DUPLICATE_EMAIL");
    }

    const now = new Date().toISOString();
    const user: UserRecord = {
      id: crypto.randomUUID(),
      email: normalizedEmail,
      name: input.name.trim(),
      role: input.role ?? "fan",
      passwordHash: input.passwordHash,
      createdAt: now,
      updatedAt: now,
    };

    getUsersMap().set(user.id, user);
    getEmailIndex().set(normalizedEmail, user.id);

    return user;
  },
};
