import { useEffect } from "react";
import { App } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@hooks/useAuth";
import {
  connectSocket,
  SOCKET_EVENTS,
  type FriendAcceptedPayload,
  type FriendRequestPayload,
} from "@/lib/socket-client";

export function useFriendsSocket(): void {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = connectSocket();

    const invalidate = (): void => {
      queryClient.invalidateQueries({ queryKey: ["friends"] });
      queryClient.invalidateQueries({ queryKey: ["friends", "requests"] });
      queryClient.invalidateQueries({ queryKey: ["friends", "suggestions"] });
    };

    const onFriendRequest = (payload: FriendRequestPayload): void => {
      invalidate();
      message.info(`${payload.sender.name} sent you a friend request`);
    };

    const onFriendAccepted = (payload: FriendAcceptedPayload): void => {
      invalidate();
      message.success(`${payload.friendship.user.name} accepted your friend request`);
    };

    socket.on(SOCKET_EVENTS.FRIEND_REQUEST, onFriendRequest);
    socket.on(SOCKET_EVENTS.FRIEND_ACCEPTED, onFriendAccepted);

    return () => {
      socket.off(SOCKET_EVENTS.FRIEND_REQUEST, onFriendRequest);
      socket.off(SOCKET_EVENTS.FRIEND_ACCEPTED, onFriendAccepted);
    };
  }, [isAuthenticated, queryClient, message]);
}
