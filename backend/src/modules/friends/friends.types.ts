import type { FriendRequest, Friendship, User } from "@prisma/client";

export interface PublicUserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface FriendDto {
  userId: string;
  friendsSince: Date;
  user: PublicUserProfile;
}

export interface FriendRequestDto {
  id: string;
  senderId: string;
  receiverId: string;
  status: FriendRequest["status"];
  createdAt: Date;
  sender: PublicUserProfile;
  receiver: PublicUserProfile;
}

export interface FriendRequestsResponse {
  incoming: FriendRequestDto[];
  outgoing: FriendRequestDto[];
}

export interface FriendSuggestionDto {
  user: PublicUserProfile;
  sharedWorkspaceCount: number;
}

export type SendFriendRequestBody = {
  userId?: string;
  email?: string;
};

export type RespondFriendRequestBody = {
  action: "accept" | "decline";
};

export type FriendUserIdParam = {
  userId: string;
};

export type FriendRequestIdParam = {
  id: string;
};

export function toPublicUserProfile(user: Pick<User, "id" | "name" | "email" | "avatarUrl">): PublicUserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
  };
}

export function canonicalFriendPair(userId1: string, userId2: string): { userAId: string; userBId: string } {
  return userId1 < userId2
    ? { userAId: userId1, userBId: userId2 }
    : { userAId: userId2, userBId: userId1 };
}

export function getFriendUserId(friendship: Friendship, currentUserId: string): string {
  return friendship.userAId === currentUserId ? friendship.userBId : friendship.userAId;
}
