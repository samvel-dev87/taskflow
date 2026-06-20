import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type { Notification, PaginatedNotifications } from "../types/notification.types";

export const notificationApi = {
  list(params?: { page?: number; limit?: number; unreadOnly?: boolean }): Promise<PaginatedNotifications> {
    return apiClient
      .get<ApiSuccessResponse<PaginatedNotifications>>("/notifications", { params })
      .then((r) => r.data.data);
  },

  unreadCount(): Promise<number> {
    return apiClient
      .get<ApiSuccessResponse<{ count: number }>>("/notifications/unread-count")
      .then((r) => r.data.data.count);
  },

  markRead(id: string): Promise<Notification> {
    return apiClient
      .patch<ApiSuccessResponse<{ notification: Notification }>>(`/notifications/${id}/read`)
      .then((r) => r.data.data.notification);
  },

  markAllRead(): Promise<number> {
    return apiClient
      .patch<ApiSuccessResponse<{ count: number }>>("/notifications/read-all")
      .then((r) => r.data.data.count);
  },
};
