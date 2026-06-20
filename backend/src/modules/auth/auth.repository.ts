import type { User, RefreshToken } from "@prisma/client";
import { prisma } from "@config/database";

export interface CreateUserData {
  name: string;
  email: string;
  password?: string;
  googleId?: string;
  avatarUrl?: string;
  isEmailVerified?: boolean;
  emailVerifyToken?: string;
  emailVerifyExpires?: Date;
}

export interface UpdateUserData {
  name?: string;
  avatarUrl?: string;
  password?: string;
  isEmailVerified?: boolean;
  emailVerifyToken?: string | null;
  emailVerifyExpires?: Date | null;
  passwordResetToken?: string | null;
  passwordResetExpires?: Date | null;
  isActive?: boolean;
  lastLoginAt?: Date;
  googleId?: string;
}

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  isEmailVerified: true,
  createdAt: true,
} as const;

const authUserSelect = {
  ...publicUserSelect,
  password: true,
  isActive: true,
  deletedAt: true,
  emailVerifyToken: true,
  emailVerifyExpires: true,
  passwordResetToken: true,
  passwordResetExpires: true,
  googleId: true,
} as const;

export async function findUserByEmail(
  email: string,
): Promise<Pick<User, keyof typeof publicUserSelect> | null> {
  return prisma.user.findUnique({ where: { email, deletedAt: null }, select: publicUserSelect });
}

export async function findUserByEmailWithPassword(email: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { email, deletedAt: null }, select: authUserSelect } as Parameters<typeof prisma.user.findUnique>[0]);
}

export async function findUserById(id: string): Promise<Pick<User, keyof typeof publicUserSelect> | null> {
  return prisma.user.findUnique({ where: { id, deletedAt: null }, select: publicUserSelect });
}

export async function findFullUserById(id: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { id, deletedAt: null }, select: authUserSelect } as Parameters<typeof prisma.user.findUnique>[0]);
}

export async function findUserByGoogleId(googleId: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { googleId }, select: authUserSelect } as Parameters<typeof prisma.user.findUnique>[0]);
}

export async function findUserByEmailVerifyToken(tokenHash: string): Promise<User | null> {
  return prisma.user.findFirst({
    where: {
      emailVerifyToken: tokenHash,
      emailVerifyExpires: { gt: new Date() },
      deletedAt: null,
    },
  });
}

export async function findUserByPasswordResetToken(tokenHash: string): Promise<User | null> {
  return prisma.user.findFirst({
    where: {
      passwordResetToken: tokenHash,
      passwordResetExpires: { gt: new Date() },
      deletedAt: null,
    },
  });
}

export async function createUser(data: CreateUserData): Promise<User> {
  return prisma.user.create({ data });
}

export async function updateUser(id: string, data: UpdateUserData): Promise<User> {
  return prisma.user.update({ where: { id }, data });
}

export async function createRefreshToken(
  userId: string,
  token: string,
  expiresAt: Date,
): Promise<void> {
  await prisma.refreshToken.create({ data: { userId, token, expiresAt } });
}

export async function findRefreshToken(token: string): Promise<RefreshToken | null> {
  return prisma.refreshToken.findUnique({
    where: { token },
  });
}

export async function deleteRefreshToken(token: string): Promise<void> {
  await prisma.refreshToken.deleteMany({ where: { token } });
}

export async function deleteAllUserRefreshTokens(userId: string): Promise<void> {
  await prisma.refreshToken.deleteMany({ where: { userId } });
}

export async function deleteExpiredRefreshTokens(): Promise<void> {
  await prisma.refreshToken.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}
