export type NotificationType =
  | "TASK_ASSIGNED"
  | "TASK_UPDATED"
  | "TASK_COMMENTED"
  | "TASK_DUE_SOON"
  | "WORKSPACE_INVITE"
  | "MENTION"
  | "CHAT_MESSAGE"
  | "CALL_INCOMING"
  | "FRIEND_REQUEST"
  | "FRIEND_ACCEPTED";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface PaginatedNotifications {
  items: Notification[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}
