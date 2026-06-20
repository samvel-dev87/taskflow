import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@hooks/useAuth";
import {
  connectSocket,
  leaveWorkspaceOnUnload,
  markWorkspaceJoined,
  markWorkspaceLeft,
  SOCKET_EVENTS,
  type PresencePayload,
} from "@/lib/socket-client";

interface PresenceContextValue {
  isOnline: (userId: string) => boolean;
}

const PresenceContext = createContext<PresenceContextValue>({
  isOnline: () => false,
});

interface PresenceProviderProps {
  workspaceId: string | null;
  children: ReactNode;
}

export function PresenceProvider({ workspaceId, children }: PresenceProviderProps) {
  const { isAuthenticated } = useAuth();
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!isAuthenticated || !workspaceId) {
      setOnlineUserIds(new Set());
      return;
    }

    const socket = connectSocket();

    const handleOnline = (payload: PresencePayload): void => {
      if (payload.workspaceId !== workspaceId) return;
      setOnlineUserIds((prev) => new Set(prev).add(payload.userId));
    };

    const handleOffline = (payload: PresencePayload): void => {
      if (payload.workspaceId !== workspaceId) return;
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        next.delete(payload.userId);
        return next;
      });
    };

    const joinWorkspace = (): void => {
      socket.emit(
        SOCKET_EVENTS.WORKSPACE_JOIN,
        { workspaceId },
        (response: { ok: boolean; onlineUserIds?: string[] }) => {
          if (response.ok && response.onlineUserIds) {
            setOnlineUserIds(new Set(response.onlineUserIds));
            markWorkspaceJoined(workspaceId);
          }
        },
      );
    };

    const handlePageHide = (): void => {
      leaveWorkspaceOnUnload(workspaceId);
    };

    socket.on(SOCKET_EVENTS.PRESENCE_ONLINE, handleOnline);
    socket.on(SOCKET_EVENTS.PRESENCE_OFFLINE, handleOffline);
    socket.io.on("reconnect", joinWorkspace);
    window.addEventListener("pagehide", handlePageHide);

    if (socket.connected) {
      joinWorkspace();
    } else {
      socket.once("connect", joinWorkspace);
    }

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      socket.io.off("reconnect", joinWorkspace);
      socket.off("connect", joinWorkspace);
      socket.off(SOCKET_EVENTS.PRESENCE_ONLINE, handleOnline);
      socket.off(SOCKET_EVENTS.PRESENCE_OFFLINE, handleOffline);
      markWorkspaceLeft(workspaceId);
      if (socket.connected) {
        socket.emit(SOCKET_EVENTS.WORKSPACE_LEAVE, { workspaceId });
      }
      setOnlineUserIds(new Set());
    };
  }, [isAuthenticated, workspaceId]);

  const isOnline = useCallback((userId: string) => onlineUserIds.has(userId), [onlineUserIds]);

  const value = useMemo(() => ({ isOnline }), [isOnline]);

  return <PresenceContext.Provider value={value}>{children}</PresenceContext.Provider>;
}

export function usePresence(): PresenceContextValue {
  return useContext(PresenceContext);
}
