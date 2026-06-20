import type { ChatMessageDto } from "@modules/chat/chat.types";
import * as chatRepository from "@modules/chat/chat.repository";
import { getSocketServer } from "./socket.server";
import { SOCKET_EVENTS, chatRoom, userRoom } from "./socket.events";

export async function emitChatMessage(conversationId: string, message: ChatMessageDto): Promise<void> {
  const io = getSocketServer();
  if (!io) return;
  io.to(chatRoom(conversationId)).emit(SOCKET_EVENTS.CHAT_MESSAGE, message);

  const participantIds = await chatRepository.getParticipantUserIds(conversationId);
  for (const userId of participantIds) {
    // Call logs are system events — deliver to every participant, including the initiator.
    if (message.type !== "CALL" && userId === message.senderId) continue;
    io.to(userRoom(userId)).emit(SOCKET_EVENTS.CHAT_MESSAGE, message);
  }
}

export function emitChatMessageUpdated(conversationId: string, message: ChatMessageDto): void {
  const io = getSocketServer();
  if (!io) return;
  io.to(chatRoom(conversationId)).emit(SOCKET_EVENTS.CHAT_MESSAGE_UPDATED, message);
}

export function emitChatMessageDeleted(
  conversationId: string,
  payload: { id: string; conversationId: string },
): void {
  const io = getSocketServer();
  if (!io) return;
  io.to(chatRoom(conversationId)).emit(SOCKET_EVENTS.CHAT_MESSAGE_DELETED, payload);
}

export function emitChatRead(conversationId: string, userId: string, readAt: Date): void {
  const io = getSocketServer();
  if (!io) return;
  io.to(chatRoom(conversationId)).emit(SOCKET_EVENTS.CHAT_READ, {
    conversationId,
    userId,
    readAt: readAt.toISOString(),
  });
}

export function emitChatTyping(
  conversationId: string,
  userId: string,
  isTyping: boolean,
  excludeSocketId?: string,
): void {
  const io = getSocketServer();
  if (!io) return;
  const payload = { conversationId, userId, isTyping };
  if (excludeSocketId) {
    io.to(chatRoom(conversationId)).except(excludeSocketId).emit(SOCKET_EVENTS.CHAT_TYPING, payload);
    return;
  }
  io.to(chatRoom(conversationId)).emit(SOCKET_EVENTS.CHAT_TYPING, payload);
}
