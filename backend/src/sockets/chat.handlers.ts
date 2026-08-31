import type { Socket } from "socket.io";
import * as chatRepository from "@modules/chat/chat.repository";
import * as chatService from "@modules/chat/chat.service";
import * as notificationService from "@modules/notifications/notification.service";
import { emitChatTyping } from "./chat.socket";
import {
  getCallSession,
  markCallAnswered,
  removeCallSession,
  upsertCallSession,
} from "./call.session.store";
import { getSocketServer } from "./socket.server";
import {
  SOCKET_EVENTS,
  chatRoom,
  messagesPageRoom,
  userRoom,
  type CallAnswerPayload,
  type CallConnectedPayload,
  type CallEndPayload,
  type CallIceCandidatePayload,
  type CallInvitePayload,
  type CallMutePayload,
  type CallCameraPayload,
  type CallRejectPayload,
} from "./socket.events";

function getChatCounts(socket: Socket): Map<string, number> {
  let counts = socket.data["chatCounts"] as Map<string, number> | undefined;
  if (!counts) {
    counts = new Map();
    socket.data["chatCounts"] = counts;
  }
  return counts;
}

async function handleChatJoin(
  socket: Socket,
  conversationId: unknown,
  callback?: (response: { ok: boolean; error?: string }) => void,
): Promise<void> {
  if (typeof conversationId !== "string" || !conversationId) {
    callback?.({ ok: false, error: "Invalid conversation ID" });
    return;
  }

  const userId = socket.data["userId"] as string;
  const isMember = await chatRepository.isParticipant(conversationId, userId);
  if (!isMember) {
    callback?.({ ok: false, error: "Forbidden" });
    return;
  }

  const counts = getChatCounts(socket);
  if ((counts.get(conversationId) ?? 0) === 0) {
    counts.set(conversationId, 1);
  }

  await socket.join(chatRoom(conversationId));
  callback?.({ ok: true });
}

function handleChatLeave(socket: Socket, conversationId: unknown): void {
  if (typeof conversationId !== "string" || !conversationId) return;
  const counts = getChatCounts(socket);
  counts.delete(conversationId);
  void socket.leave(chatRoom(conversationId));
}

/** Deliver call signaling to every other participant via their user room (reliable 1:1 delivery). */
async function relayCallToParticipants(
  socket: Socket,
  conversationId: string,
  event: string,
  payload: unknown,
): Promise<boolean> {
  const userId = socket.data["userId"] as string;
  const isMember = await chatRepository.isParticipant(conversationId, userId);
  if (!isMember) return false;

  const io = getSocketServer();
  if (!io) return false;

  const participantIds = await chatRepository.getParticipantUserIds(conversationId);
  for (const participantId of participantIds) {
    if (participantId === userId) continue;
    io.to(userRoom(participantId)).emit(event, payload);
  }
  return true;
}

async function persistCallLog(
  callId: string,
  outcome: "COMPLETED" | "REJECTED" | "MISSED" | "CANCELLED",
  durationSeconds?: number,
): Promise<void> {
  const session = getCallSession(callId);
  if (!session) return;

  await chatService.recordCallLog({
    conversationId: session.conversationId,
    callId: session.callId,
    initiatorId: session.initiatorId,
    callType: session.callType,
    outcome,
    durationSeconds,
  });
  removeCallSession(callId);
}

export function registerChatSocketHandlers(socket: Socket): void {
  const userId = socket.data["userId"] as string;
  socket.data["chatCounts"] = new Map<string, number>();

  socket.on(SOCKET_EVENTS.CHAT_JOIN, (payload, callback) => {
    void handleChatJoin(socket, payload?.conversationId, callback);
  });

  socket.on(SOCKET_EVENTS.CHAT_LEAVE, (payload) => {
    handleChatLeave(socket, payload?.conversationId);
  });

  socket.on(SOCKET_EVENTS.MESSAGES_PAGE_JOIN, () => {
    void socket.join(messagesPageRoom(userId));
  });

  socket.on(SOCKET_EVENTS.MESSAGES_PAGE_LEAVE, () => {
    void socket.leave(messagesPageRoom(userId));
  });

  socket.on(SOCKET_EVENTS.CHAT_TYPING, (payload) => {
    if (typeof payload?.conversationId !== "string") return;
    void emitChatTyping(payload.conversationId, userId, Boolean(payload.isTyping), socket.id);
  });

  socket.on(SOCKET_EVENTS.CALL_INVITE, (payload: CallInvitePayload) => {
    if (typeof payload?.conversationId !== "string" || typeof payload?.callId !== "string") return;
    upsertCallSession({
      callId: payload.callId,
      conversationId: payload.conversationId,
      initiatorId: payload.callerId,
      callType: payload.callType,
      startedAt: Date.now(),
    });
    void relayCallToParticipants(socket, payload.conversationId, SOCKET_EVENTS.CALL_INVITE, payload);
    void (async () => {
      const participantIds = await chatRepository.getParticipantUserIds(payload.conversationId);
      await notificationService.notifyIncomingCall({
        recipientIds: participantIds,
        callerId: payload.callerId,
        callerName: payload.callerName?.trim() || "Someone",
        conversationId: payload.conversationId,
        callId: payload.callId,
        callType: payload.callType,
      });
    })();
  });

  socket.on(SOCKET_EVENTS.CALL_ANSWER, (payload: CallAnswerPayload) => {
    if (typeof payload?.conversationId !== "string") return;
    if (typeof payload?.callId === "string") markCallAnswered(payload.callId);

    const session = getCallSession(payload.callId);
    const answeredAt = session?.answeredAt;
    const io = getSocketServer();

    if (answeredAt && io) {
      const connectedPayload: CallConnectedPayload = {
        conversationId: payload.conversationId,
        callId: payload.callId,
        answeredAt,
      };
      io.to(chatRoom(payload.conversationId)).emit(SOCKET_EVENTS.CALL_CONNECTED, connectedPayload);
      socket.emit(SOCKET_EVENTS.CALL_CONNECTED, connectedPayload);
      void relayCallToParticipants(
        socket,
        payload.conversationId,
        SOCKET_EVENTS.CALL_CONNECTED,
        connectedPayload,
      );
    }

    void relayCallToParticipants(socket, payload.conversationId, SOCKET_EVENTS.CALL_ANSWER, {
      ...payload,
      ...(answeredAt ? { answeredAt } : {}),
    });
  });

  socket.on(SOCKET_EVENTS.CALL_ICE_CANDIDATE, (payload: CallIceCandidatePayload) => {
    if (typeof payload?.conversationId !== "string") return;
    void relayCallToParticipants(
      socket,
      payload.conversationId,
      SOCKET_EVENTS.CALL_ICE_CANDIDATE,
      payload,
    );
  });

  socket.on(SOCKET_EVENTS.CALL_END, (payload: CallEndPayload) => {
    if (typeof payload?.conversationId !== "string" || typeof payload?.callId !== "string") return;
    void relayCallToParticipants(
      socket,
      payload.conversationId,
      SOCKET_EVENTS.CALL_END,
      { ...payload, userId },
    );
    void (async () => {
      const session = getCallSession(payload.callId);
      if (!session) return;
      if (session.answeredAt) {
        const durationSeconds = Math.max(1, Math.floor((Date.now() - session.answeredAt) / 1000));
        await persistCallLog(payload.callId, "COMPLETED", durationSeconds);
        return;
      }
      const outcome = userId === session.initiatorId ? "CANCELLED" : "MISSED";
      await persistCallLog(payload.callId, outcome);
    })();
  });

  socket.on(SOCKET_EVENTS.CALL_REJECT, (payload: CallRejectPayload) => {
    if (typeof payload?.conversationId !== "string" || typeof payload?.callId !== "string") return;
    void relayCallToParticipants(
      socket,
      payload.conversationId,
      SOCKET_EVENTS.CALL_REJECT,
      { ...payload, userId },
    );
    void persistCallLog(payload.callId, "REJECTED");
  });

  socket.on(SOCKET_EVENTS.CALL_MUTE, (payload: CallMutePayload) => {
    if (typeof payload?.conversationId !== "string" || typeof payload?.callId !== "string") return;
    void relayCallToParticipants(
      socket,
      payload.conversationId,
      SOCKET_EVENTS.CALL_MUTE,
      { ...payload, userId },
    );
  });

  socket.on(SOCKET_EVENTS.CALL_CAMERA, (payload: CallCameraPayload) => {
    if (typeof payload?.conversationId !== "string" || typeof payload?.callId !== "string") return;
    void relayCallToParticipants(
      socket,
      payload.conversationId,
      SOCKET_EVENTS.CALL_CAMERA,
      { ...payload, userId },
    );
  });
}

export function clearChatRooms(socket: Socket): void {
  const userId = socket.data["userId"] as string;
  const counts = socket.data["chatCounts"] as Map<string, number> | undefined;
  if (!counts) return;
  for (const conversationId of [...counts.keys()]) {
    void socket.leave(chatRoom(conversationId));
  }
  counts.clear();
  void socket.leave(messagesPageRoom(userId));
}

export { userRoom };
