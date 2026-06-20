import { useEffect, useRef } from "react";
import { App } from "antd";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useAuth } from "@hooks/useAuth";
import { connectSocket, SOCKET_EVENTS, type ChatMessagePayload } from "@/lib/socket-client";
import type { ChatMessage } from "../types/chat.types";
import { appendMessageToCache, type MessagesPage } from "./useChat";

function normalizeChatMessage(payload: ChatMessagePayload): ChatMessage {
  return {
    id: payload.id,
    conversationId: payload.conversationId,
    senderId: payload.senderId,
    type: payload.type ?? "TEXT",
    content: payload.content,
    callId: payload.callId ?? null,
    callType: payload.callType ?? null,
    callOutcome: payload.callOutcome ?? null,
    callDurationSeconds: payload.callDurationSeconds ?? null,
    callInitiatorId: payload.callInitiatorId ?? null,
    editedAt: null,
    deletedAt: null,
    createdAt: payload.createdAt,
    sender: payload.sender,
  };
}

export function useMessagesPageSocket(): void {
  useEffect(() => {
    const socket = connectSocket();

    const join = (): void => {
      socket.emit(SOCKET_EVENTS.MESSAGES_PAGE_JOIN);
    };

    socket.io.on("reconnect", join);

    if (socket.connected) join();
    else socket.once("connect", join);

    return () => {
      socket.emit(SOCKET_EVENTS.MESSAGES_PAGE_LEAVE);
      socket.io.off("reconnect", join);
      socket.off("connect", join);
    };
  }, []);
}

export function useChatSocket(conversationId: string | null): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!conversationId) return;

    const socket = connectSocket();

    const join = (): void => {
      socket.emit(SOCKET_EVENTS.CHAT_JOIN, { conversationId });
    };

    const handleMessage = (payload: ChatMessagePayload): void => {
      if (payload.conversationId !== conversationId) return;
      queryClient.setQueryData<InfiniteData<MessagesPage>>(
        ["chat", "messages", conversationId],
        (prev) => {
          if (!prev?.pages.length) return prev;
          return appendMessageToCache(prev, normalizeChatMessage(payload));
        },
      );
      queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
      queryClient.invalidateQueries({ queryKey: ["chat", "unread-count"] });
    };

    const handleUpdated = (payload: ChatMessagePayload): void => {
      if (payload.conversationId !== conversationId) return;
      queryClient.invalidateQueries({ queryKey: ["chat", "messages", conversationId] });
    };

    const handleDeleted = (payload: { id: string; conversationId: string }): void => {
      if (payload.conversationId !== conversationId) return;
      queryClient.invalidateQueries({ queryKey: ["chat", "messages", conversationId] });
    };

    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, handleMessage);
    socket.on(SOCKET_EVENTS.CHAT_MESSAGE_UPDATED, handleUpdated);
    socket.on(SOCKET_EVENTS.CHAT_MESSAGE_DELETED, handleDeleted);
    socket.io.on("reconnect", join);

    if (socket.connected) join();
    else socket.once("connect", join);

    return () => {
      socket.emit(SOCKET_EVENTS.CHAT_LEAVE, { conversationId });
      socket.io.off("reconnect", join);
      socket.off("connect", join);
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE, handleMessage);
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE_UPDATED, handleUpdated);
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE_DELETED, handleDeleted);
    };
  }, [conversationId, queryClient]);
}

export function useChatGlobalSocket(): void {
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const locationRef = useRef(location);
  const seenMessageIdsRef = useRef(new Set<string>());

  locationRef.current = location;

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = connectSocket();

    const invalidate = (): void => {
      queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
      queryClient.invalidateQueries({ queryKey: ["chat", "unread-count"] });
    };

    const onMessage = (payload: ChatMessagePayload): void => {
      if (seenMessageIdsRef.current.has(payload.id)) return;
      seenMessageIdsRef.current.add(payload.id);
      setTimeout(() => seenMessageIdsRef.current.delete(payload.id), 5_000);

      invalidate();

      if (!user || payload.senderId === user.id) return;
      if (payload.type === "CALL") return;

      if (locationRef.current.pathname.startsWith("/messages")) return;

      const preview =
        payload.content.length > 60 ? `${payload.content.slice(0, 60)}…` : payload.content;
      message.info({
        content: `${payload.sender.name}: ${preview}`,
        onClick: () => navigate(`/messages?conversation=${payload.conversationId}`),
      });
    };

    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, onMessage);
    socket.on(SOCKET_EVENTS.CHAT_READ, invalidate);

    return () => {
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE, onMessage);
      socket.off(SOCKET_EVENTS.CHAT_READ, invalidate);
    };
  }, [isAuthenticated, user, queryClient, message, navigate]);
}
