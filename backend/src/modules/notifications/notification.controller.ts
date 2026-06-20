import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendSuccess } from "@common/utils/api-response.util";
import * as notificationService from "./notification.service";
import type { ListNotificationsQuery } from "./notification.types";

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await notificationService.listNotifications(
    req.user!.sub,
    req.query as ListNotificationsQuery,
  );
  sendSuccess(res, result, "Notifications retrieved successfully");
});

export const unreadCount = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const count = await notificationService.getUnreadCount(req.user!.sub);
  sendSuccess(res, { count }, "Unread count retrieved successfully");
});

export const markRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const notification = await notificationService.markNotificationRead(
    req.user!.sub,
    req.params["id"]!,
  );
  sendSuccess(res, { notification }, "Notification marked as read");
});

export const markAllRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const count = await notificationService.markAllNotificationsRead(req.user!.sub);
  sendSuccess(res, { count }, "All notifications marked as read");
});
