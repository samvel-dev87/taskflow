import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { connectSocket, SOCKET_EVENTS, type ChatTypingPayload } from "@/lib/socket-client";

const TYPING_STOP_MS = 2_500;
const TYPING_EXPIRE_MS = 4_000;

export function useChatTyping(
  conversationId: string | null,
  participantNames: Map<string, string>,
  currentUserId: string | undefined,
): { typingLabel: string | null; notifyTyping: () => void; stopTyping: () => void } {
  const [typingUserIds, setTypingUserIds] = useState<Set<string>>(new Set());
  const stopEmitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expireTimeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const isTypingRef = useRef(false);

  const stopTyping = useCallback((): void => {
    if (!conversationId) return;
    if (stopEmitTimeoutRef.current) {
      clearTimeout(stopEmitTimeoutRef.current);
      stopEmitTimeoutRef.current = null;
    }
    if (!isTypingRef.current) return;
    isTypingRef.current = false;
    connectSocket().emit(SOCKET_EVENTS.CHAT_TYPING, { conversationId, isTyping: false });
  }, [conversationId]);

  const notifyTyping = useCallback((): void => {
    if (!conversationId) return;
    const socket = connectSocket();
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit(SOCKET_EVENTS.CHAT_TYPING, { conversationId, isTyping: true });
    }
    if (stopEmitTimeoutRef.current) clearTimeout(stopEmitTimeoutRef.current);
    stopEmitTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, TYPING_STOP_MS);
  }, [conversationId, stopTyping]);

  useEffect(() => {
    if (!conversationId) return;

    const socket = connectSocket();

    const clearExpire = (userId: string): void => {
      const existing = expireTimeoutsRef.current.get(userId);
      if (existing) clearTimeout(existing);
      expireTimeoutsRef.current.delete(userId);
    };

    const scheduleExpire = (userId: string): void => {
      clearExpire(userId);
      const timeout = setTimeout(() => {
        setTypingUserIds((prev) => {
          if (!prev.has(userId)) return prev;
          const next = new Set(prev);
          next.delete(userId);
          return next;
        });
        expireTimeoutsRef.current.delete(userId);
      }, TYPING_EXPIRE_MS);
      expireTimeoutsRef.current.set(userId, timeout);
    };

    const handleTyping = (payload: ChatTypingPayload): void => {
      if (payload.conversationId !== conversationId) return;
      if (payload.userId === currentUserId) return;

      if (payload.isTyping) {
        setTypingUserIds((prev) => {
          const next = new Set(prev);
          next.add(payload.userId);
          return next;
        });
        scheduleExpire(payload.userId);
        return;
      }

      clearExpire(payload.userId);
      setTypingUserIds((prev) => {
        if (!prev.has(payload.userId)) return prev;
        const next = new Set(prev);
        next.delete(payload.userId);
        return next;
      });
    };

    socket.on(SOCKET_EVENTS.CHAT_TYPING, handleTyping);

    return () => {
      socket.off(SOCKET_EVENTS.CHAT_TYPING, handleTyping);
      stopTyping();
      for (const timeout of expireTimeoutsRef.current.values()) {
        clearTimeout(timeout);
      }
      expireTimeoutsRef.current.clear();
      setTypingUserIds(new Set());
    };
  }, [conversationId, currentUserId, stopTyping]);

  const typingLabel = useMemo(() => {
    const names = [...typingUserIds]
      .filter((id) => id !== currentUserId)
      .map((id) => participantNames.get(id) ?? "Someone");
    if (names.length === 0) return null;
    if (names.length === 1) return `${names[0]} is typing…`;
    if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
    return `${names.length} people are typing…`;
  }, [typingUserIds, participantNames, currentUserId]);

  return { typingLabel, notifyTyping, stopTyping };
}
