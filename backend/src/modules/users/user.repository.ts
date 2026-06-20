import { prisma } from "@config/database";

const profileSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  isEmailVerified: true,
  createdAt: true,
  password: true,
} as const;

export type UserProfileRecord = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  isEmailVerified: boolean;
  createdAt: Date;
  password: string | null;
};

export async function findProfileById(userId: string): Promise<UserProfileRecord | null> {
  return prisma.user.findFirst({
    where: { id: userId, deletedAt: null, isActive: true },
    select: profileSelect,
  });
}

export async function updateProfile(
  userId: string,
  data: { name?: string; avatarUrl?: string },
): Promise<UserProfileRecord> {
  return prisma.user.update({
    where: { id: userId },
    data,
    select: profileSelect,
  });
}

export async function updatePassword(userId: string, hashedPassword: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });
}

export async function usersShareWorkspace(userId: string, otherUserId: string): Promise<boolean> {
  const shared = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspace: {
        members: { some: { userId: otherUserId } },
      },
    },
    select: { id: true },
  });
  return !!shared;
}

export async function listWorkspaceUserProfiles(workspaceId: string): Promise<
  Array<{ id: string; name: string; email: string; avatarUrl: string | null }>
> {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
    select: {
      user: {
        select: { id: true, name: true, email: true, avatarUrl: true },
      },
    },
  });

  return members.map((m) => m.user);
}
