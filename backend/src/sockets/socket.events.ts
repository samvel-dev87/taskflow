export const SOCKET_EVENTS = {
  NOTIFICATION_NEW: "notification:new",
  NOTIFICATION_READ: "notification:read",

  WORKSPACE_JOIN: "workspace:join",
  WORKSPACE_LEAVE: "workspace:leave",

  TASK_CREATED: "task:created",
  TASK_UPDATED: "task:updated",
  TASK_MOVED: "task:moved",
  TASK_DELETED: "task:deleted",
  COMMENT_CREATED: "comment:created",

  PRESENCE_ONLINE: "presence:online",
  PRESENCE_OFFLINE: "presence:offline",

  CHAT_JOIN: "chat:join",
  CHAT_LEAVE: "chat:leave",
  MESSAGES_PAGE_JOIN: "messages:page:join",
  MESSAGES_PAGE_LEAVE: "messages:page:leave",
  CHAT_MESSAGE: "chat:message",
  CHAT_MESSAGE_UPDATED: "chat:message:updated",
  CHAT_MESSAGE_DELETED: "chat:message:deleted",
  CHAT_TYPING: "chat:typing",
  CHAT_READ: "chat:read",

  CALL_INVITE: "call:invite",
  CALL_ANSWER: "call:answer",
  CALL_CONNECTED: "call:connected",
  CALL_ICE_CANDIDATE: "call:ice-candidate",
  CALL_END: "call:end",
  CALL_REJECT: "call:reject",
  CALL_MUTE: "call:mute",
  CALL_CAMERA: "call:camera",

  FRIEND_REQUEST: "friend:request",
  FRIEND_ACCEPTED: "friend:accepted",
} as const;

export function userRoom(userId: string): string {
  return `user:${userId}`;
}

export function workspaceRoom(workspaceId: string): string {
  return `workspace:${workspaceId}`;
}

export function chatRoom(conversationId: string): string {
  return `chat:${conversationId}`;
}

export function messagesPageRoom(userId: string): string {
  return `messages-page:${userId}`;
}

export interface TaskSocketPayload {
  workspaceId: string;
  projectId: string;
  taskId: string;
  actorId: string;
}

export interface CommentSocketPayload extends TaskSocketPayload {
  commentId: string;
}

export interface PresencePayload {
  workspaceId: string;
  userId: string;
}

export interface ChatTypingPayload {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

export interface ChatReadPayload {
  conversationId: string;
  userId: string;
  readAt: string;
}

export interface CallInvitePayload {
  conversationId: string;
  callId: string;
  callerId: string;
  callerName?: string;
  callerAvatarUrl?: string | null;
  callType: "audio" | "video";
  offer: Record<string, unknown>;
}

export interface CallAnswerPayload {
  conversationId: string;
  callId: string;
  answer: Record<string, unknown>;
  answeredAt?: number;
}

export interface CallConnectedPayload {
  conversationId: string;
  callId: string;
  answeredAt: number;
}

export interface CallIceCandidatePayload {
  conversationId: string;
  callId: string;
  candidate: Record<string, unknown>;
}

export interface CallEndPayload {
  conversationId: string;
  callId: string;
  userId: string;
}

export interface CallRejectPayload {
  conversationId: string;
  callId: string;
  userId: string;
}

export interface CallMutePayload {
  conversationId: string;
  callId: string;
  userId: string;
  isMuted: boolean;
}

export interface CallCameraPayload {
  conversationId: string;
  callId: string;
  userId: string;
  isCameraOff: boolean;
}

export interface FriendRequestSocketPayload {
  id: string;
  senderId: string;
  receiverId: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  createdAt: string;
  sender: { id: string; name: string; email: string; avatarUrl: string | null };
  receiver: { id: string; name: string; email: string; avatarUrl: string | null };
}

export interface FriendAcceptedSocketPayload {
  request: FriendRequestSocketPayload;
  friendship: {
    userId: string;
    friendsSince: string;
    user: { id: string; name: string; email: string; avatarUrl: string | null };
  };
}
