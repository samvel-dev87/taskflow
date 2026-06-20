import type { Notification, NotificationType, Prisma } from "@prisma/client";
import { prisma } from "@config/database";

export interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export async function createNotification(data: CreateNotificationData): Promise<Notification> {
  return prisma.notification.create({
    data: {
      userId: data.userId,
      type: data.type,
      title: data.title,
      message: data.message,
      metadata: data.metadata as Prisma.InputJsonValue | undefined,
    },
  });
}

export async function findByInvitationAndUser(
  userId: string,
  invitationId: string,
): Promise<Notification | null> {
  return prisma.notification.findFirst({
    where: {
      userId,
      metadata: { path: ["invitationId"], equals: invitationId },
    },
  });
}

export async function listNotifications(
  userId: string,
  skip: number,
  limit: number,
  unreadOnly?: boolean,
): Promise<{ items: Notification[]; total: number }> {
  const where: Prisma.NotificationWhereInput = {
    userId,
    ...(unreadOnly ? { isRead: false } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.notification.count({ where }),
  ]);

  return { items, total };
}

export async function countUnread(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, isRead: false } });
}

export async function markAsRead(userId: string, notificationId: string): Promise<Notification | null> {
  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });
  if (!existing) return null;

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });
}

export async function markAllAsRead(userId: string): Promise<number> {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return result.count;
}

export async function findDueSoonNotification(
  userId: string,
  taskId: string,
  dueDateKey: string,
): Promise<Notification | null> {
  return prisma.notification.findFirst({
    where: {
      userId,
      type: "TASK_DUE_SOON",
      AND: [
        { metadata: { path: ["taskId"], equals: taskId } },
        { metadata: { path: ["dueDateKey"], equals: dueDateKey } },
      ],
    },
  });
}
export async function markInviteNotificationsRead(
  userId: string,
  invitationId: string,
): Promise<void> {
  await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
      metadata: { path: ["invitationId"], equals: invitationId },
    },
    data: { isRead: true },
  });
}

export async function findUnreadFriendRequestNotification(
  userId: string,
  requestId: string,
): Promise<Notification | null> {
  return prisma.notification.findFirst({
    where: {
      userId,
      type: "FRIEND_REQUEST",
      isRead: false,
      metadata: { path: ["requestId"], equals: requestId },
    },
  });
}

export async function markFriendRequestNotificationsRead(
  userId: string,
  requestId: string,
): Promise<void> {
  await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
      type: "FRIEND_REQUEST",
      metadata: { path: ["requestId"], equals: requestId },
    },
    data: { isRead: true },
  });
}

export async function findUnreadCallNotification(
  userId: string,
  callId: string,
): Promise<Notification | null> {
  return prisma.notification.findFirst({
    where: {
      userId,
      type: "CALL_INCOMING",
      isRead: false,
      metadata: { path: ["callId"], equals: callId },
    },
  });
}
