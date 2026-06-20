import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@hooks/useAuth";
import {
  connectSocket,
  SOCKET_EVENTS,
  type CommentSocketPayload,
  type TaskSocketPayload,
} from "@/lib/socket-client";

export function useProjectTasksSocket(
  workspaceId: string | undefined,
  projectId: string | undefined,
): void {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || !workspaceId || !projectId) return;

    const socket = connectSocket();

    const invalidateProjectTasks = (): void => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "projects"] });
    };

    const handleTaskEvent = (payload: TaskSocketPayload): void => {
      if (payload.projectId !== projectId) return;
      invalidateProjectTasks();
      queryClient.invalidateQueries({ queryKey: ["tasks", payload.taskId] });
    };

    const handleCommentEvent = (payload: CommentSocketPayload): void => {
      if (payload.projectId !== projectId) return;
      queryClient.invalidateQueries({ queryKey: ["comments", payload.taskId] });
      invalidateProjectTasks();
    };

    socket.on(SOCKET_EVENTS.TASK_CREATED, handleTaskEvent);
    socket.on(SOCKET_EVENTS.TASK_UPDATED, handleTaskEvent);
    socket.on(SOCKET_EVENTS.TASK_MOVED, handleTaskEvent);
    socket.on(SOCKET_EVENTS.TASK_DELETED, handleTaskEvent);
    socket.on(SOCKET_EVENTS.COMMENT_CREATED, handleCommentEvent);

    return () => {
      socket.off(SOCKET_EVENTS.TASK_CREATED, handleTaskEvent);
      socket.off(SOCKET_EVENTS.TASK_UPDATED, handleTaskEvent);
      socket.off(SOCKET_EVENTS.TASK_MOVED, handleTaskEvent);
      socket.off(SOCKET_EVENTS.TASK_DELETED, handleTaskEvent);
      socket.off(SOCKET_EVENTS.COMMENT_CREATED, handleCommentEvent);
    };
  }, [isAuthenticated, workspaceId, projectId, queryClient]);
}
