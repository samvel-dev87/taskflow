import type { FriendRequest, Friendship, Prisma } from "@prisma/client";
import { prisma } from "@config/database";
import { canonicalFriendPair } from "./friends.types";

const userSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
} as const;

const friendRequestInclude = {
  sender: { select: userSelect },
  receiver: { select: userSelect },
} satisfies Prisma.FriendRequestInclude;

export async function findUserById(userId: string) {
  return prisma.user.findFirst({
    where: { id: userId, deletedAt: null, isActive: true },
    select: userSelect,
  });
}

export async function findUserByEmail(email: string) {
  return prisma.user.findFirst({
    where: { email: email.toLowerCase(), deletedAt: null, isActive: true },
    select: userSelect,
  });
}

export async function findFriendship(userId1: string, userId2: string): Promise<Friendship | null> {
  const { userAId, userBId } = canonicalFriendPair(userId1, userId2);
  return prisma.friendship.findUnique({
    where: { userAId_userBId: { userAId, userBId } },
  });
}

export async function listFriendships(userId: string) {
  return prisma.friendship.findMany({
    where: {
      OR: [{ userAId: userId }, { userBId: userId }],
    },
    include: {
      userA: { select: userSelect },
      userB: { select: userSelect },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findPendingRequestBetween(senderId: string, receiverId: string) {
  return prisma.friendRequest.findFirst({
    where: {
      OR: [
        { senderId, receiverId, status: "PENDING" },
        { senderId: receiverId, receiverId: senderId, status: "PENDING" },
      ],
    },
  });
}

export async function findFriendRequestById(id: string) {
  return prisma.friendRequest.findUnique({
    where: { id },
    include: friendRequestInclude,
  });
}

export async function createFriendRequest(senderId: string, receiverId: string) {
  return prisma.friendRequest.create({
    data: { senderId, receiverId },
    include: friendRequestInclude,
  });
}

export async function listPendingRequests(userId: string) {
  const requests = await prisma.friendRequest.findMany({
    where: {
      status: "PENDING",
      OR: [{ senderId: userId }, { receiverId: userId }],
    },
    include: friendRequestInclude,
    orderBy: { createdAt: "desc" },
  });

  return {
    incoming: requests.filter((r) => r.receiverId === userId),
    outgoing: requests.filter((r) => r.senderId === userId),
  };
}

export async function updateFriendRequestStatus(
  id: string,
  status: FriendRequest["status"],
): Promise<FriendRequest> {
  return prisma.friendRequest.update({
    where: { id },
    data: { status },
  });
}

export async function createFriendship(userId1: string, userId2: string) {
  const { userAId, userBId } = canonicalFriendPair(userId1, userId2);
  return prisma.friendship.create({
    data: { userAId, userBId },
    include: {
      userA: { select: userSelect },
      userB: { select: userSelect },
    },
  });
}

export async function deleteFriendship(userId1: string, userId2: string) {
  const { userAId, userBId } = canonicalFriendPair(userId1, userId2);
  return prisma.friendship.delete({
    where: { userAId_userBId: { userAId, userBId } },
  });
}

export async function listWorkspaceTeammateIds(userId: string): Promise<string[]> {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });

  const workspaceIds = memberships.map((m) => m.workspaceId);
  if (workspaceIds.length === 0) return [];

  const teammates = await prisma.workspaceMember.findMany({
    where: {
      workspaceId: { in: workspaceIds },
      userId: { not: userId },
      user: { deletedAt: null, isActive: true },
    },
    select: { userId: true, workspaceId: true },
  });

  return [...new Set(teammates.map((t) => t.userId))];
}

export async function countSharedWorkspaces(userId: string, otherUserId: string): Promise<number> {
  const myWorkspaces = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  const myIds = myWorkspaces.map((w) => w.workspaceId);
  if (myIds.length === 0) return 0;

  return prisma.workspaceMember.count({
    where: {
      userId: otherUserId,
      workspaceId: { in: myIds },
    },
  });
}

export async function findUsersByIds(userIds: string[]) {
  if (userIds.length === 0) return [];
  return prisma.user.findMany({
    where: { id: { in: userIds }, deletedAt: null, isActive: true },
    select: userSelect,
  });
}
