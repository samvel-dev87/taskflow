import type { PublicUserProfile } from "@features/friends/types/friend.types";

export type ChatConversationType = "DIRECT" | "GROUP";

export type ChatMessageType = "TEXT" | "CALL";

export type ChatCallType = "AUDIO" | "VIDEO";

export type ChatCallOutcome = "COMPLETED" | "REJECTED" | "MISSED" | "CANCELLED";

export interface ChatMessage {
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
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  sender: PublicUserProfile;
}

export interface ChatParticipant {
  userId: string;
  joinedAt: string;
  lastReadAt: string | null;
  user: PublicUserProfile;
}

export interface ChatConversation {
  id: string;
  type: ChatConversationType;
  name: string | null;
  avatarUrl: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  participants: ChatParticipant[];
  lastMessage: ChatMessage | null;
  unreadCount: number;
}

export interface RtcConfig {
  iceServers: RTCIceServer[];
}

export type CallType = "audio" | "video";

export interface ActiveCall {
  callId: string;
  conversationId: string;
  callType: CallType;
  isIncoming: boolean;
  remoteUserId: string;
  remoteName: string;
  remoteAvatarUrl: string | null;
}
