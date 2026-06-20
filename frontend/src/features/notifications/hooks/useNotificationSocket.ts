import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@hooks/useAuth";
import { connectSocket, disconnectSocket, SOCKET_EVENTS } from "@/lib/socket-client";
import { playNotificationSound } from "../utils/notification-sound.util";
import type { Notification } from "../types/notification.types";

function shouldSuppressChatNotification(
  payload: Notification | undefined,
  pathname: string,
  search: string,
): boolean {
  if (!payload || !pathname.startsWith("/messages")) return false;

  if (payload.type === "CHAT_MESSAGE") return true;

  if (payload.type === "CALL_INCOMING") {
    const conversationId = payload.metadata?.conversationId;
    const activeConversationId = new URLSearchParams(search).get("conversation");
    return typeof conversationId === "string" && conversationId === activeConversationId;
  }

  return false;
}

export function useNotificationSocket(): void {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();
  const locationRef = useRef(location);

  locationRef.current = location;

  useEffect(() => {
    if (!isAuthenticated) {
      disconnectSocket();
      return;
    }

    const socket = connectSocket();

    const onNotificationNew = (payload?: Notification): void => {
      if (
        shouldSuppressChatNotification(
          payload,
          locationRef.current.pathname,
          locationRef.current.search,
        )
      ) {
        return;
      }

      if (payload?.type !== "CALL_INCOMING") {
        playNotificationSound();
      }
      queryClient.setQueryData<number>(["notifications", "unread-count"], (prev) => (prev ?? 0) + 1);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["invitations", "mine"] });
    };

    const onNotificationRead = (): void => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    };

    socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, onNotificationNew);
    socket.on(SOCKET_EVENTS.NOTIFICATION_READ, onNotificationRead);

    return () => {
      socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, onNotificationNew);
      socket.off(SOCKET_EVENTS.NOTIFICATION_READ, onNotificationRead);
    };
  }, [isAuthenticated, queryClient]);
}
