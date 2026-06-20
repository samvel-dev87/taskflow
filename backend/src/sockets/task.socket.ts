import { emitToWorkspace } from "./socket.server";
import { SOCKET_EVENTS, type CommentSocketPayload, type TaskSocketPayload } from "./socket.events";

export function broadcastTaskCreated(payload: TaskSocketPayload): void {
  emitToWorkspace(payload.workspaceId, SOCKET_EVENTS.TASK_CREATED, payload, payload.actorId);
}

export function broadcastTaskUpdated(payload: TaskSocketPayload): void {
  emitToWorkspace(payload.workspaceId, SOCKET_EVENTS.TASK_UPDATED, payload, payload.actorId);
}

export function broadcastTaskMoved(payload: TaskSocketPayload): void {
  emitToWorkspace(payload.workspaceId, SOCKET_EVENTS.TASK_MOVED, payload, payload.actorId);
}

export function broadcastTaskDeleted(payload: TaskSocketPayload): void {
  emitToWorkspace(payload.workspaceId, SOCKET_EVENTS.TASK_DELETED, payload, payload.actorId);
}

export function broadcastCommentCreated(payload: CommentSocketPayload): void {
  emitToWorkspace(payload.workspaceId, SOCKET_EVENTS.COMMENT_CREATED, payload, payload.actorId);
}
