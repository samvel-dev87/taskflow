import { BadRequestError, ForbiddenError, NotFoundError } from "@common/errors";
import { env } from "@config/env";
import {
  emitChatMessage,
  emitChatMessageDeleted,
  emitChatMessageUpdated,
  emitChatRead,
} from "@sockets/chat.socket";
import * as notificationService from "@modules/notifications/notification.service";
import * as chatRepository from "./chat.repository";
import type {
  ChatConversationDto,
  ChatConversationWithRelations,
  ChatMessageDto,
  CreateConversationBody,
  EditMessageBody,
  ListMessagesQuery,
  MarkReadBody,
  SendMessageBody,
} from "./chat.types";
import { toPublicUserProfile } from "./chat.types";
import { buildCallLogPreview } from "./call-log.util";

function toMessageDto(message: {
  id: string;
  conversationId: string;
  senderId: string;
  type: "TEXT" | "CALL";
  content: string;
  callId: string | null;
  callType: "AUDIO" | "VIDEO" | null;
  callOutcome: "COMPLETED" | "REJECTED" | "MISSED" | "CANCELLED" | null;
  callDurationSeconds: number | null;
  callInitiatorId: string | null;
  editedAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  sender: { id: string; name: string; email: string; avatarUrl: string | null };
}): ChatMessageDto {
  return {
    id: message.id,
    conversationId: message.conversationId,
    senderId: message.senderId,
    type: message.type,
    content: message.content,
    callId: message.callId,
    callType: message.callType,
    callOutcome: message.callOutcome,
    callDurationSeconds: message.callDurationSeconds,
    callInitiatorId: message.callInitiatorId,
    editedAt: message.editedAt,
    deletedAt: message.deletedAt,
    createdAt: message.createdAt,
    sender: toPublicUserProfile(message.sender),
  };
}

async function toConversationDto(
  conversation: ChatConversationWithRelations,
  currentUserId: string,
): Promise<ChatConversationDto> {
  const unreadCount = await chatRepository.countUnreadMessages(conversation.id, currentUserId);
  const lastMessage = conversation.messages[0] ? toMessageDto(conversation.messages[0]) : null;

  return {
    id: conversation.id,
    type: conversation.type,
    name: conversation.name,
    avatarUrl: conversation.avatarUrl,
    createdById: conversation.createdById,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    participants: conversation.participants.map((p) => ({
      userId: p.userId,
      joinedAt: p.joinedAt,
      lastReadAt: p.lastReadAt,
      user: toPublicUserProfile(p.user),
    })),
    lastMessage,
    unreadCount,
  };
}

async function assertParticipant(conversationId: string, userId: string): Promise<void> {
  const isMember = await chatRepository.isParticipant(conversationId, userId);
  if (!isMember) throw new ForbiddenError("You are not a participant in this conversation");
}

export async function listConversations(userId: string): Promise<ChatConversationDto[]> {
  const conversations = await chatRepository.listConversationsForUser(userId);
  return Promise.all(conversations.map((c) => toConversationDto(c, userId)));
}

export async function getUnreadTotal(userId: string): Promise<number> {
  const conversations = await chatRepository.listConversationsForUser(userId);
  const counts = await Promise.all(
    conversations.map((c) => chatRepository.countUnreadMessages(c.id, userId)),
  );
  return counts.reduce((sum, n) => sum + n, 0);
}

export async function createConversation(
  userId: string,
  body: CreateConversationBody,
): Promise<ChatConversationDto> {
  if (body.type === "direct") {
    if (body.userId === userId) throw new BadRequestError("You cannot start a chat with yourself");

    const target = await chatRepository.findUserById(body.userId);
    if (!target) throw new NotFoundError("User not found");

    const existing = await chatRepository.findDirectConversation(userId, body.userId);
    if (existing) return toConversationDto(existing, userId);

    const created = await chatRepository.createDirectConversation(userId, body.userId);
    return toConversationDto(created, userId);
  }

  const uniqueIds = [...new Set(body.memberIds.filter((id) => id !== userId))];
  if (uniqueIds.length === 0) {
    throw new BadRequestError("Group chat requires at least one other member");
  }

  for (const memberId of uniqueIds) {
    const user = await chatRepository.findUserById(memberId);
    if (!user) throw new NotFoundError(`User ${memberId} not found`);
  }

  const created = await chatRepository.createGroupConversation(userId, body.name.trim(), uniqueIds);
  return toConversationDto(created, userId);
}

export async function getConversation(userId: string, conversationId: string): Promise<ChatConversationDto> {
  await assertParticipant(conversationId, userId);
  const conversation = await chatRepository.findConversationById(conversationId);
  if (!conversation) throw new NotFoundError("Conversation not found");
  return toConversationDto(conversation, userId);
}

export async function listMessages(
  userId: string,
  conversationId: string,
  query: ListMessagesQuery,
) {
  await assertParticipant(conversationId, userId);
  const limit = Math.min(100, Math.max(1, parseInt(String(query.limit ?? "50"), 10) || 50));
  const messages = await chatRepository.listMessages(conversationId, limit, query.cursor);
  return {
    items: messages.reverse().map(toMessageDto),
    hasMore: messages.length === limit,
  };
}

export async function sendMessage(
  userId: string,
  conversationId: string,
  body: SendMessageBody,
): Promise<ChatMessageDto> {
  await assertParticipant(conversationId, userId);
  const content = body.content.trim();
  if (!content) throw new BadRequestError("Message content cannot be empty");

  const message = await chatRepository.createMessage(conversationId, userId, content);
  const dto = toMessageDto(message);
  await emitChatMessage(conversationId, dto);

  const participantIds = await chatRepository.getParticipantUserIds(conversationId);
  const preview = content.length > 120 ? `${content.slice(0, 120)}…` : content;
  await notificationService.notifyChatMessage({
    recipientIds: participantIds,
    senderId: userId,
    senderName: message.sender.name,
    conversationId,
    messageId: message.id,
    preview,
  });

  return dto;
}

export async function editMessage(
  userId: string,
  messageId: string,
  body: EditMessageBody,
): Promise<ChatMessageDto> {
  const message = await chatRepository.findMessageById(messageId);
  if (!message || message.deletedAt) throw new NotFoundError("Message not found");
  if (message.senderId !== userId) throw new ForbiddenError("You can only edit your own messages");

  await assertParticipant(message.conversationId, userId);
  const content = body.content.trim();
  if (!content) throw new BadRequestError("Message content cannot be empty");

  const updated = await chatRepository.updateMessage(messageId, content);
  const dto = toMessageDto(updated);
  emitChatMessageUpdated(message.conversationId, dto);
  return dto;
}

export async function deleteMessage(userId: string, messageId: string): Promise<ChatMessageDto> {
  const message = await chatRepository.findMessageById(messageId);
  if (!message || message.deletedAt) throw new NotFoundError("Message not found");
  if (message.senderId !== userId) throw new ForbiddenError("You can only delete your own messages");

  await assertParticipant(message.conversationId, userId);
  const deleted = await chatRepository.softDeleteMessage(messageId);
  const dto = toMessageDto(deleted);
  emitChatMessageDeleted(message.conversationId, { id: dto.id, conversationId: dto.conversationId });
  return dto;
}

export async function markRead(
  userId: string,
  conversationId: string,
  body: MarkReadBody,
): Promise<void> {
  await assertParticipant(conversationId, userId);
  const readAt = new Date();

  if (body.messageId) {
    const message = await chatRepository.findMessageById(body.messageId);
    if (!message || message.conversationId !== conversationId) {
      throw new NotFoundError("Message not found in this conversation");
    }
  }

  await chatRepository.markConversationRead(conversationId, userId, readAt);
  emitChatRead(conversationId, userId, readAt);
}

export function getRtcConfig(): { iceServers: Array<{ urls: string | string[]; username?: string; credential?: string }> } {
  const iceServers: Array<{ urls: string | string[]; username?: string; credential?: string }> = [
    { urls: "stun:stun.l.google.com:19302" },
  ];

  if (env.TURN_URL) {
    iceServers.push({
      urls: env.TURN_URL,
      username: env.TURN_USERNAME,
      credential: env.TURN_CREDENTIAL,
    });
  }

  return { iceServers };
}

export async function recordCallLog(params: {
  conversationId: string;
  callId: string;
  initiatorId: string;
  callType: "audio" | "video";
  outcome: "COMPLETED" | "REJECTED" | "MISSED" | "CANCELLED";
  durationSeconds?: number;
}): Promise<ChatMessageDto | null> {
  const existing = await chatRepository.findCallLogByCallId(params.callId);
  if (existing) return toMessageDto(existing);

  const callType = params.callType === "video" ? "VIDEO" : "AUDIO";
  const content = buildCallLogPreview(callType, params.outcome, params.durationSeconds);

  const message = await chatRepository.createCallLogMessage({
    conversationId: params.conversationId,
    initiatorId: params.initiatorId,
    callId: params.callId,
    callType,
    callOutcome: params.outcome,
    callDurationSeconds: params.durationSeconds,
    content,
  });

  const dto = toMessageDto(message);
  await emitChatMessage(params.conversationId, dto);
  return dto;
}
