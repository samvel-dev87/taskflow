import type { FriendDto, FriendRequestDto } from "@modules/friends/friends.types";
import { emitToUser } from "./socket.server";
import {
  SOCKET_EVENTS,
  type FriendAcceptedSocketPayload,
  type FriendRequestSocketPayload,
} from "./socket.events";

function toFriendRequestPayload(request: FriendRequestDto): FriendRequestSocketPayload {
  return {
    id: request.id,
    senderId: request.senderId,
    receiverId: request.receiverId,
    status: request.status,
    createdAt: request.createdAt.toISOString(),
    sender: request.sender,
    receiver: request.receiver,
  };
}

function toFriendPayload(friend: FriendDto): FriendAcceptedSocketPayload["friendship"] {
  return {
    userId: friend.userId,
    friendsSince: friend.friendsSince.toISOString(),
    user: friend.user,
  };
}

export function emitFriendRequest(receiverId: string, request: FriendRequestDto): void {
  emitToUser(receiverId, SOCKET_EVENTS.FRIEND_REQUEST, toFriendRequestPayload(request));
}

export function emitFriendAccepted(
  senderId: string,
  request: FriendRequestDto,
  friendship: FriendDto,
): void {
  const payload: FriendAcceptedSocketPayload = {
    request: { ...toFriendRequestPayload(request), status: "ACCEPTED" },
    friendship: toFriendPayload(friendship),
  };
  emitToUser(senderId, SOCKET_EVENTS.FRIEND_ACCEPTED, payload);
}
