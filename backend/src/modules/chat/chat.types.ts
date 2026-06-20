import type { ChatCallOutcome, ChatCallType, ChatConversation, ChatConversationType, ChatMessage, ChatMessageType } from "@prisma/client";

export interface PublicUserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface ChatMessageDto {
  id: string;
  conversationId: string;
  senderId: string;
  type: ChatMessageType;
  content: string;
  callId: string | null;
  callType: ChatCallType | null;
  callOutcome: ChatCallOutcome | null;
  callDurationSeconds: number | null;
  callInitiatorId: string | null;
  editedAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  sender: PublicUserProfile;
}

export interface ChatParticipantDto {
  userId: string;
  joinedAt: Date;
  lastReadAt: Date | null;
  user: PublicUserProfile;
}

export interface ChatConversationDto {
  id: string;
  type: ChatConversationType;
  name: string | null;
  avatarUrl: string | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  participants: ChatParticipantDto[];
  lastMessage: ChatMessageDto | null;
  unreadCount: number;
}

export interface CreateDirectConversationBody {
  userId: string;
}

export interface CreateGroupConversationBody {
  name: string;
  memberIds: string[];
}

export type CreateConversationBody =
  | ({ type: "direct" } & CreateDirectConversationBody)
  | ({ type: "group" } & CreateGroupConversationBody);

export interface SendMessageBody {
  content: string;
}

export interface EditMessageBody {
  content: string;
}

export interface MarkReadBody {
  messageId?: string;
}

export interface ListMessagesQuery {
  cursor?: string;
  limit?: string;
}

export interface ConversationIdParam {
  id: string;
}

export interface MessageIdParam {
  id: string;
}

export function toPublicUserProfile(user: {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}): PublicUserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
  };
}

export type ChatMessageWithSender = ChatMessage & { sender: PublicUserProfile };

export type ChatConversationWithRelations = ChatConversation & {
  participants: Array<{
    userId: string;
    joinedAt: Date;
    lastReadAt: Date | null;
    user: PublicUserProfile;
  }>;
  messages: ChatMessageWithSender[];
};
