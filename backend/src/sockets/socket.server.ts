import type { Server as HttpServer } from "node:http";
import type { Socket } from "socket.io";
import { Server } from "socket.io";
import { env } from "@config/env";
import { COOKIE_NAMES } from "@common/constants";
import { verifyAccessToken } from "@common/utils/jwt.util";
import { logger } from "@common/logger";
import * as workspaceRepository from "@modules/workspaces/workspace.repository";
import {
  SOCKET_EVENTS,
  chatRoom,
  messagesPageRoom,
  userRoom,
  workspaceRoom,
  type CommentSocketPayload,
  type PresencePayload,
  type TaskSocketPayload,
} from "./socket.events";
import * as presenceStore from "./presence.store";
import { registerChatSocketHandlers, clearChatRooms } from "./chat.handlers";

let io: Server | null = null;

function parseCookieValue(cookieHeader: string | undefined, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

function getSocketWorkspaceCounts(socket: Socket): Map<string, number> {
  let counts = socket.data["workspaceCounts"] as Map<string, number> | undefined;
  if (!counts) {
    counts = new Map();
    socket.data["workspaceCounts"] = counts;
  }
  return counts;
}

function emitPresenceOnline(workspaceId: string, userId: string, excludeSocketId?: string): void {
  if (!io) return;
  const payload: PresencePayload = { workspaceId, userId };
  if (excludeSocketId) {
    io.to(workspaceRoom(workspaceId)).except(excludeSocketId).emit(SOCKET_EVENTS.PRESENCE_ONLINE, payload);
    return;
  }
  io.to(workspaceRoom(workspaceId)).emit(SOCKET_EVENTS.PRESENCE_ONLINE, payload);
}

function emitPresenceOffline(workspaceId: string, userId: string): void {
  if (!io) return;
  const payload: PresencePayload = { workspaceId, userId };
  io.to(workspaceRoom(workspaceId)).emit(SOCKET_EVENTS.PRESENCE_OFFLINE, payload);
}

function addUserPresence(socket: Socket, workspaceId: string, userId: string): void {
  const counts = getSocketWorkspaceCounts(socket);
  if ((counts.get(workspaceId) ?? 0) > 0) return;

  counts.set(workspaceId, 1);
  const becameOnline = presenceStore.markUserJoinedWorkspace(workspaceId, userId);
  if (becameOnline) {
    emitPresenceOnline(workspaceId, userId, socket.id);
  }
}

function removeUserPresence(socket: Socket, workspaceId: string, userId: string): void {
  const counts = getSocketWorkspaceCounts(socket);
  if ((counts.get(workspaceId) ?? 0) === 0) return;

  counts.delete(workspaceId);
  const becameOffline = presenceStore.markUserLeftWorkspace(workspaceId, userId);
  if (becameOffline) {
    emitPresenceOffline(workspaceId, userId);
  }
}

function clearSocketPresence(socket: Socket, userId: string): void {
  if (socket.data["presenceCleared"]) return;
  socket.data["presenceCleared"] = true;

  const counts = getSocketWorkspaceCounts(socket);
  for (const workspaceId of [...counts.keys()]) {
    removeUserPresence(socket, workspaceId, userId);
  }
}

async function handleWorkspaceJoin(
  socket: Socket,
  workspaceId: unknown,
  callback?: (response: { ok: boolean; onlineUserIds?: string[]; error?: string }) => void,
): Promise<void> {
  if (typeof workspaceId !== "string" || !workspaceId) {
    callback?.({ ok: false, error: "Invalid workspace ID" });
    return;
  }

  const userId = socket.data["userId"] as string;
  const membership = await workspaceRepository.findMembership(workspaceId, userId);
  if (!membership) {
    callback?.({ ok: false, error: "Forbidden" });
    return;
  }

  await socket.join(workspaceRoom(workspaceId));
  addUserPresence(socket, workspaceId, userId);
  logger.debug({ userId, workspaceId }, "Joined workspace room");
  callback?.({ ok: true, onlineUserIds: presenceStore.getOnlineUserIds(workspaceId) });
}

function handleWorkspaceLeave(socket: Socket, workspaceId: unknown): void {
  if (typeof workspaceId !== "string" || !workspaceId) return;
  const userId = socket.data["userId"] as string;
  void socket.leave(workspaceRoom(workspaceId));
  removeUserPresence(socket, workspaceId, userId);
}

export function initSocketServer(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
    path: "/socket.io",
    pingInterval: 10_000,
    pingTimeout: 5_000,
  });

  io.use((socket, next) => {
    try {
      const token = parseCookieValue(socket.handshake.headers.cookie, COOKIE_NAMES.ACCESS_TOKEN);
      if (!token) {
        next(new Error("Unauthorized"));
        return;
      }
      const payload = verifyAccessToken(token);
      socket.data["userId"] = payload.sub;
      socket.data["workspaceCounts"] = new Map<string, number>();
      socket.data["chatCounts"] = new Map<string, number>();
      socket.data["presenceCleared"] = false;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data["userId"] as string;
    void socket.join(userRoom(userId));
    logger.debug({ userId }, "Socket connected");

    socket.on(SOCKET_EVENTS.WORKSPACE_JOIN, (payload, callback) => {
      void handleWorkspaceJoin(socket, payload?.workspaceId, callback);
    });

    socket.on(SOCKET_EVENTS.WORKSPACE_LEAVE, (payload) => {
      handleWorkspaceLeave(socket, payload?.workspaceId);
    });

    registerChatSocketHandlers(socket);

    socket.on("disconnecting", () => {
      clearSocketPresence(socket, userId);
      clearChatRooms(socket);
    });

    socket.on("disconnect", () => {
      clearSocketPresence(socket, userId);
      logger.debug({ userId }, "Socket disconnected");
    });
  });

  return io;
}

export function getSocketServer(): Server | null {
  return io;
}

export function isUserOnMessagesPage(userId: string): boolean {
  if (!io) return false;
  const room = messagesPageRoom(userId);
  const sockets = io.sockets.adapter.rooms.get(room);
  return Boolean(sockets && sockets.size > 0);
}

export function isUserInChatRoom(userId: string, conversationId: string): boolean {
  if (!io) return false;
  const room = chatRoom(conversationId);
  const sockets = io.sockets.adapter.rooms.get(room);
  if (!sockets) return false;

  for (const socketId of sockets) {
    const socket = io.sockets.sockets.get(socketId);
    if (socket?.data["userId"] === userId) return true;
  }
  return false;
}

export function emitToUser(userId: string, event: string, data: unknown): void {
  if (!io) return;
  io.to(userRoom(userId)).emit(event, data);
}

export function emitToWorkspace(
  workspaceId: string,
  event: string,
  data: TaskSocketPayload | CommentSocketPayload,
  excludeUserId?: string,
): void {
  if (!io) return;

  const room = workspaceRoom(workspaceId);
  if (excludeUserId) {
    io.to(room).except(userRoom(excludeUserId)).emit(event, data);
    return;
  }

  io.to(room).emit(event, data);
}

export function emitNotificationRead(userId: string, notificationId: string): void {
  emitToUser(userId, SOCKET_EVENTS.NOTIFICATION_READ, { notificationId });
}

export { resetPresenceStore } from "./presence.store";
