import type { Notification } from "../types/notification.types";

export function getNotificationPath(notification: Notification): string | null {
  const metadata = notification.metadata;
  if (!metadata) return null;

  if (notification.type === "WORKSPACE_INVITE") {
    if (metadata["action"] === "invited") {
      return "/dashboard";
    }
    if (metadata["action"] === "accepted" && typeof metadata["workspaceId"] === "string") {
      return `/workspaces/${metadata["workspaceId"]}/settings`;
    }
  }

  if (
    (notification.type === "TASK_ASSIGNED" ||
      notification.type === "TASK_COMMENTED" ||
      notification.type === "TASK_UPDATED" ||
      notification.type === "TASK_DUE_SOON" ||
      notification.type === "MENTION") &&
    typeof metadata["workspaceId"] === "string" &&
    typeof metadata["projectId"] === "string"
  ) {
    if (typeof metadata["taskId"] === "string") {
      return `/workspaces/${metadata["workspaceId"]}/projects/${metadata["projectId"]}/tasks/${metadata["taskId"]}`;
    }
    return `/workspaces/${metadata["workspaceId"]}/projects/${metadata["projectId"]}/tasks`;
  }

  if (
    (notification.type === "CHAT_MESSAGE" || notification.type === "CALL_INCOMING") &&
    typeof metadata["conversationId"] === "string"
  ) {
    return `/messages?conversation=${metadata["conversationId"]}`;
  }

  if (notification.type === "FRIEND_REQUEST" || notification.type === "FRIEND_ACCEPTED") {
    return "/friends";
  }

  return null;
}
