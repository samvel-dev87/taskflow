import type { Friendship } from "@prisma/client";
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from "@common/errors";
import * as friendsRepository from "./friends.repository";
import type {
  FriendDto,
  FriendRequestDto,
  FriendRequestsResponse,
  FriendSuggestionDto,
  PublicUserProfile,
  RespondFriendRequestBody,
  SendFriendRequestBody,
} from "./friends.types";
import { emitFriendAccepted, emitFriendRequest } from "@sockets/friends.socket";
import * as notificationService from "@modules/notifications/notification.service";
import { getFriendUserId, toPublicUserProfile } from "./friends.types";

function toFriendRequestDto(request: {
  id: string;
  senderId: string;
  receiverId: string;
  status: FriendRequestDto["status"];
  createdAt: Date;
  sender: PublicUserProfile;
  receiver: PublicUserProfile;
}): FriendRequestDto {
  return {
    id: request.id,
    senderId: request.senderId,
    receiverId: request.receiverId,
    status: request.status,
    createdAt: request.createdAt,
    sender: request.sender,
    receiver: request.receiver,
  };
}

function toFriendDto(friendship: Friendship & { userA: PublicUserProfile; userB: PublicUserProfile }, currentUserId: string): FriendDto {
  const friendUserId = getFriendUserId(friendship, currentUserId);
  const friendUser = friendship.userA.id === friendUserId ? friendship.userA : friendship.userB;
  return {
    userId: friendUserId,
    friendsSince: friendship.createdAt,
    user: friendUser,
  };
}

export async function listFriends(userId: string): Promise<FriendDto[]> {
  const friendships = await friendsRepository.listFriendships(userId);
  return friendships.map((f) => toFriendDto(f, userId));
}

export async function listFriendRequests(userId: string): Promise<FriendRequestsResponse> {
  const { incoming, outgoing } = await friendsRepository.listPendingRequests(userId);
  return {
    incoming: incoming.map((r) =>
      toFriendRequestDto({
        ...r,
        sender: toPublicUserProfile(r.sender),
        receiver: toPublicUserProfile(r.receiver),
      }),
    ),
    outgoing: outgoing.map((r) =>
      toFriendRequestDto({
        ...r,
        sender: toPublicUserProfile(r.sender),
        receiver: toPublicUserProfile(r.receiver),
      }),
    ),
  };
}

export async function sendFriendRequest(userId: string, body: SendFriendRequestBody): Promise<FriendRequestDto> {
  let targetUser: PublicUserProfile | null = null;

  if (body.userId) {
    if (body.userId === userId) throw new BadRequestError("You cannot send a friend request to yourself");
    targetUser = await friendsRepository.findUserById(body.userId);
  } else if (body.email) {
    const found = await friendsRepository.findUserByEmail(body.email);
    if (found) {
      if (found.id === userId) throw new BadRequestError("You cannot send a friend request to yourself");
      targetUser = found;
    }
  }

  if (!targetUser) throw new NotFoundError("User not found");

  const existingFriendship = await friendsRepository.findFriendship(userId, targetUser.id);
  if (existingFriendship) throw new ConflictError("You are already friends with this user");

  const pending = await friendsRepository.findPendingRequestBetween(userId, targetUser.id);
  if (pending) throw new ConflictError("A friend request already exists between you and this user");

  const request = await friendsRepository.createFriendRequest(userId, targetUser.id);
  const dto = toFriendRequestDto({
    ...request,
    sender: toPublicUserProfile(request.sender),
    receiver: toPublicUserProfile(request.receiver),
  });
  emitFriendRequest(targetUser.id, dto);
  await notificationService.notifyFriendRequest({
    receiverId: targetUser.id,
    senderId: userId,
    senderName: dto.sender.name,
    requestId: dto.id,
  });
  return dto;
}

export async function respondToFriendRequest(
  userId: string,
  requestId: string,
  body: RespondFriendRequestBody,
): Promise<{ request: FriendRequestDto; friendship?: FriendDto }> {
  const request = await friendsRepository.findFriendRequestById(requestId);
  if (!request) throw new NotFoundError("Friend request not found");
  if (request.receiverId !== userId) throw new ForbiddenError("You can only respond to requests sent to you");
  if (request.status !== "PENDING") throw new BadRequestError("This friend request has already been responded to");

  const dto = toFriendRequestDto({
    ...request,
    sender: toPublicUserProfile(request.sender),
    receiver: toPublicUserProfile(request.receiver),
  });

  if (body.action === "decline") {
    await friendsRepository.updateFriendRequestStatus(requestId, "DECLINED");
    await notificationService.markFriendRequestNotificationsRead(userId, requestId);
    return { request: { ...dto, status: "DECLINED" } };
  }

  await friendsRepository.updateFriendRequestStatus(requestId, "ACCEPTED");
  const friendship = await friendsRepository.createFriendship(request.senderId, request.receiverId);
  const acceptedRequest = { ...dto, status: "ACCEPTED" as const };
  const friendshipDto = toFriendDto(
    {
      ...friendship,
      userA: toPublicUserProfile(friendship.userA),
      userB: toPublicUserProfile(friendship.userB),
    },
    userId,
  );
  const friendshipForSender = toFriendDto(
    {
      ...friendship,
      userA: toPublicUserProfile(friendship.userA),
      userB: toPublicUserProfile(friendship.userB),
    },
    request.senderId,
  );
  emitFriendAccepted(request.senderId, acceptedRequest, friendshipForSender);
  await notificationService.markFriendRequestNotificationsRead(userId, requestId);
  await notificationService.notifyFriendAccepted({
    senderId: request.senderId,
    accepterId: userId,
    accepterName: dto.receiver.name,
    requestId: request.id,
  });
  return {
    request: acceptedRequest,
    friendship: friendshipDto,
  };
}

export async function removeFriend(userId: string, friendUserId: string): Promise<void> {
  if (userId === friendUserId) throw new BadRequestError("Invalid friend user id");

  const friendship = await friendsRepository.findFriendship(userId, friendUserId);
  if (!friendship) throw new NotFoundError("Friendship not found");

  await friendsRepository.deleteFriendship(userId, friendUserId);
}

export async function listFriendSuggestions(userId: string): Promise<FriendSuggestionDto[]> {
  const teammateIds = await friendsRepository.listWorkspaceTeammateIds(userId);
  if (teammateIds.length === 0) return [];

  const friendships = await friendsRepository.listFriendships(userId);
  const friendIds = new Set(friendships.map((f) => getFriendUserId(f, userId)));

  const { incoming, outgoing } = await friendsRepository.listPendingRequests(userId);
  const pendingIds = new Set<string>();
  for (const r of [...incoming, ...outgoing]) {
    pendingIds.add(r.senderId);
    pendingIds.add(r.receiverId);
  }
  pendingIds.delete(userId);

  const candidateIds = teammateIds.filter((id) => !friendIds.has(id) && !pendingIds.has(id));
  const users = await friendsRepository.findUsersByIds(candidateIds);

  const suggestions: FriendSuggestionDto[] = [];
  for (const user of users) {
    const sharedWorkspaceCount = await friendsRepository.countSharedWorkspaces(userId, user.id);
    suggestions.push({
      user: toPublicUserProfile(user),
      sharedWorkspaceCount,
    });
  }

  return suggestions.sort((a, b) => b.sharedWorkspaceCount - a.sharedWorkspaceCount);
}

export async function areFriends(userId1: string, userId2: string): Promise<boolean> {
  const friendship = await friendsRepository.findFriendship(userId1, userId2);
  return Boolean(friendship);
}
