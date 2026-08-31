import { io, type Socket } from "socket.io-client";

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

export interface ChatMessagePayload {
  id: string;
  conversationId: string;
  senderId: string;
  type?: "TEXT" | "CALL";
  content: string;
  callId?: string | null;
  callType?: "AUDIO" | "VIDEO" | null;
  callOutcome?: "COMPLETED" | "REJECTED" | "MISSED" | "CANCELLED" | null;
  callDurationSeconds?: number | null;
  callInitiatorId?: string | null;
  createdAt: string;
  sender: { id: string; name: string; email: string; avatarUrl: string | null };
}

export interface CallInvitePayload {
  conversationId: string;
  callId: string;
  callerId: string;
  callerName: string;
  callerAvatarUrl: string | null;
  callType: "audio" | "video";
  offer: RTCSessionDescriptionInit;
}

export interface CallAnswerPayload {
  conversationId: string;
  callId: string;
  answer: RTCSessionDescriptionInit;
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
  candidate: RTCIceCandidateInit;
}

export interface CallEndPayload {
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

export interface ChatTypingPayload {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

export interface FriendRequestPayload {
  id: string;
  senderId: string;
  receiverId: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  createdAt: string;
  sender: { id: string; name: string; email: string; avatarUrl: string | null };
  receiver: { id: string; name: string; email: string; avatarUrl: string | null };
}

export interface FriendAcceptedPayload {
  request: FriendRequestPayload;
  friendship: {
    userId: string;
    friendsSince: string;
    user: { id: string; name: string; email: string; avatarUrl: string | null };
  };
}

const SOCKET_URL =
  typeof window !== "undefined"
    ? (import.meta.env["VITE_API_URL"] as string | undefined)?.replace(/\/api\/v1\/?$/, "") ||
      window.location.origin
    : "http://localhost:5001";

let socket: Socket | null = null;
const joinedWorkspaces = new Set<string>();

export function getSocket(): Socket | null {
  return socket;
}

export function markWorkspaceJoined(workspaceId: string): void {
  joinedWorkspaces.add(workspaceId);
}

export function markWorkspaceLeft(workspaceId: string): void {
  joinedWorkspaces.delete(workspaceId);
}

export function connectSocket(): Socket {
  if (socket?.connected) return socket;

  if (socket) {
    socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    withCredentials: true,
    transports: ["websocket", "polling"],
    path: "/socket.io",
    autoConnect: true,
  });

  return socket;
}

export function disconnectSocket(): void {
  if (!socket) return;

  for (const workspaceId of joinedWorkspaces) {
    socket.emit(SOCKET_EVENTS.WORKSPACE_LEAVE, { workspaceId });
  }
  joinedWorkspaces.clear();
  socket.disconnect();
  socket = null;
}

export function leaveWorkspaceOnUnload(workspaceId: string): void {
  if (!socket?.connected) return;
  markWorkspaceLeft(workspaceId);
  socket.emit(SOCKET_EVENTS.WORKSPACE_LEAVE, { workspaceId });
}
