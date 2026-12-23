import { Prisma, type User as PrismaUser } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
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

function mapPrismaUserToRecord(user: PrismaUser): UserRecord {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    passwordHash: user.passwordHash,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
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
 * Prisma-backed UserRepository for PostgreSQL.
 * Schema lives in `prisma/schema.prisma`.
 */
export const userRepository: UserRepository = {
  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    return user ? mapPrismaUserToRecord(user) : null;
  },

  async findById(id: string): Promise<UserRecord | null> {
    const user = await prisma.user.findUnique({
      where: { id },
    });
    return user ? mapPrismaUserToRecord(user) : null;
  },

  async create(input: CreateUserInput): Promise<UserRecord> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const normalizedName = input.name.trim();
    const role: UserRole = input.role ?? "fan";

    try {
      const user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: normalizedName,
          passwordHash: input.passwordHash,
          role,
        },
      });
      return mapPrismaUserToRecord(user);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new Error("DUPLICATE_EMAIL");
      }
      throw error;
    }
  },
};
