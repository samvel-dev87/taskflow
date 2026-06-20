import type { Notification, Role } from "@prisma/client";
import { parsePagination } from "@common/utils/pagination.util";
import { buildPaginationMeta } from "@common/utils/api-response.util";
import { NotFoundError } from "@common/errors";
import {
  emitNotificationRead,
  emitToUser,
  isUserInChatRoom,
  isUserOnMessagesPage,
} from "@sockets/socket.server";
import { SOCKET_EVENTS } from "@sockets/socket.events";
import * as invitationRepository from "@modules/invitations/invitation.repository";
import * as friendsRepository from "@modules/friends/friends.repository";
import * as notificationRepository from "./notification.repository";
import type { ListNotificationsQuery, NotificationDto } from "./notification.types";

function toNotificationDto(notification: Notification): NotificationDto {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    isRead: notification.isRead,
    metadata: (notification.metadata as Record<string, unknown> | null) ?? null,
    createdAt: notification.createdAt,
  };
}

async function createAndDeliver(data: notificationRepository.CreateNotificationData): Promise<NotificationDto> {
  const notification = await notificationRepository.createNotification(data);
  const dto = toNotificationDto(notification);
  emitToUser(data.userId, SOCKET_EVENTS.NOTIFICATION_NEW, dto);
  return dto;
}

export async function notifyWorkspaceInvite(params: {
  userId: string;
  workspaceId: string;
  workspaceName: string;
  invitationId: string;
  inviterName: string;
  role: Role;
}): Promise<void> {
  const existing = await notificationRepository.findByInvitationAndUser(
    params.userId,
    params.invitationId,
  );
  if (existing) return;

  await createAndDeliver({
    userId: params.userId,
    type: "WORKSPACE_INVITE",
    title: "Workspace invitation",
    message: `${params.inviterName} invited you to join ${params.workspaceName} as a ${params.role.toLowerCase()}.`,
    metadata: {
      action: "invited",
      workspaceId: params.workspaceId,
      invitationId: params.invitationId,
      role: params.role,
    },
  });
}

export async function notifyInvitationAccepted(params: {
  inviterId: string;
  memberName: string;
  workspaceId: string;
  workspaceName: string;
  invitationId: string;
}): Promise<void> {
  await createAndDeliver({
    userId: params.inviterId,
    type: "WORKSPACE_INVITE",
    title: "Invitation accepted",
    message: `${params.memberName} accepted your invitation to join ${params.workspaceName}.`,
    metadata: {
      action: "accepted",
      workspaceId: params.workspaceId,
      invitationId: params.invitationId,
      memberName: params.memberName,
    },
  });
}

export async function syncPendingInviteNotifications(userId: string, email: string): Promise<void> {
  const invitations = await invitationRepository.findPendingInvitationsByEmail(email);

  for (const invitation of invitations) {
    const existing = await notificationRepository.findByInvitationAndUser(userId, invitation.id);
    if (existing) continue;

    await createAndDeliver({
      userId,
      type: "WORKSPACE_INVITE",
      title: "Workspace invitation",
      message: `${invitation.invitedBy.name} invited you to join ${invitation.workspace.name} as a ${invitation.role.toLowerCase()}.`,
      metadata: {
        action: "invited",
        workspaceId: invitation.workspaceId,
        invitationId: invitation.id,
        role: invitation.role,
      },
    });
  }
}

export async function syncPendingFriendRequestNotifications(userId: string): Promise<void> {
  const { incoming } = await friendsRepository.listPendingRequests(userId);

  for (const request of incoming) {
    await notifyFriendRequest({
      receiverId: userId,
      senderId: request.senderId,
      senderName: request.sender.name,
      requestId: request.id,
    });
  }
}

export async function markInviteAcceptedForUser(userId: string, invitationId: string): Promise<void> {
  await notificationRepository.markInviteNotificationsRead(userId, invitationId);
}

export async function markFriendRequestNotificationsRead(userId: string, requestId: string): Promise<void> {
  await notificationRepository.markFriendRequestNotificationsRead(userId, requestId);
}

export async function notifyTaskAssigned(params: {
  assigneeId: string;
  actorId: string;
  actorName: string;
  taskId: string;
  taskTitle: string;
  workspaceId: string;
  projectId: string;
}): Promise<void> {
  if (params.assigneeId === params.actorId) return;

  await createAndDeliver({
    userId: params.assigneeId,
    type: "TASK_ASSIGNED",
    title: "Task assigned to you",
    message: `${params.actorName} assigned you to "${params.taskTitle}".`,
    metadata: {
      taskId: params.taskId,
      workspaceId: params.workspaceId,
      projectId: params.projectId,
    },
  });
}

export async function notifyTaskCommented(params: {
  recipientIds: string[];
  actorId: string;
  actorName: string;
  taskId: string;
  taskTitle: string;
  workspaceId: string;
  projectId: string;
  commentId: string;
}): Promise<void> {
  const recipients = [...new Set(params.recipientIds)].filter((id) => id !== params.actorId);

  await Promise.all(
    recipients.map((userId) =>
      createAndDeliver({
        userId,
        type: "TASK_COMMENTED",
        title: "New comment on task",
        message: `${params.actorName} commented on "${params.taskTitle}".`,
        metadata: {
          taskId: params.taskId,
          workspaceId: params.workspaceId,
          projectId: params.projectId,
          commentId: params.commentId,
        },
      }),
    ),
  );
}

export async function notifyTaskMoved(params: {
  recipientIds: string[];
  actorId: string;
  actorName: string;
  taskId: string;
  taskTitle: string;
  workspaceId: string;
  projectId: string;
  columnName: string;
}): Promise<void> {
  const recipients = [...new Set(params.recipientIds)].filter((id) => id !== params.actorId);

  await Promise.all(
    recipients.map((userId) =>
      createAndDeliver({
        userId,
        type: "TASK_UPDATED",
        title: "Task moved",
        message: `${params.actorName} moved "${params.taskTitle}" to ${params.columnName}.`,
        metadata: {
          action: "moved",
          taskId: params.taskId,
          workspaceId: params.workspaceId,
          projectId: params.projectId,
          columnName: params.columnName,
        },
      }),
    ),
  );
}

export async function notifyTaskDueSoon(params: {
  userId: string;
  taskId: string;
  taskTitle: string;
  workspaceId: string;
  projectId: string;
  dueDate: Date;
  dueDateKey: string;
}): Promise<boolean> {
  const existing = await notificationRepository.findDueSoonNotification(
    params.userId,
    params.taskId,
    params.dueDateKey,
  );
  if (existing) return false;

  const dueLabel = params.dueDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  await createAndDeliver({
    userId: params.userId,
    type: "TASK_DUE_SOON",
    title: "Task due soon",
    message: `"${params.taskTitle}" is due on ${dueLabel}.`,
    metadata: {
      taskId: params.taskId,
      workspaceId: params.workspaceId,
      projectId: params.projectId,
      dueDateKey: params.dueDateKey,
    },
  });

  return true;
}

export async function notifyMention(params: {
  userId: string;
  actorId: string;
  actorName: string;
  taskId: string;
  taskTitle: string;
  workspaceId: string;
  projectId: string;
  commentId: string;
}): Promise<void> {
  if (params.userId === params.actorId) return;

  await createAndDeliver({
    userId: params.userId,
    type: "MENTION",
    title: "You were mentioned",
    message: `${params.actorName} mentioned you in "${params.taskTitle}".`,
    metadata: {
      taskId: params.taskId,
      workspaceId: params.workspaceId,
      projectId: params.projectId,
      commentId: params.commentId,
    },
  });
}

export async function notifyChatMessage(params: {
  recipientIds: string[];
  senderId: string;
  senderName: string;
  conversationId: string;
  messageId: string;
  preview: string;
}): Promise<void> {
  const recipients = [...new Set(params.recipientIds)].filter(
    (id) => id !== params.senderId && !isUserOnMessagesPage(id),
  );

  await Promise.all(
    recipients.map((userId) =>
      createAndDeliver({
        userId,
        type: "CHAT_MESSAGE",
        title: `Message from ${params.senderName}`,
        message: params.preview,
        metadata: {
          conversationId: params.conversationId,
          messageId: params.messageId,
          senderId: params.senderId,
        },
      }),
    ),
  );
}

export async function notifyIncomingCall(params: {
  recipientIds: string[];
  callerId: string;
  callerName: string;
  conversationId: string;
  callId: string;
  callType: "audio" | "video";
}): Promise<void> {
  const recipients = [...new Set(params.recipientIds)].filter(
    (id) => id !== params.callerId && !isUserInChatRoom(id, params.conversationId),
  );
  const callLabel = params.callType === "video" ? "video" : "audio";

  await Promise.all(
    recipients.map(async (userId) => {
      const existing = await notificationRepository.findUnreadCallNotification(userId, params.callId);
      if (existing) return;

      await createAndDeliver({
        userId,
        type: "CALL_INCOMING",
        title: `Incoming ${callLabel} call`,
        message: `${params.callerName} is calling you.`,
        metadata: {
          conversationId: params.conversationId,
          callId: params.callId,
          callerId: params.callerId,
          callType: params.callType,
        },
      });
    }),
  );
}

export async function notifyFriendRequest(params: {
  receiverId: string;
  senderId: string;
  senderName: string;
  requestId: string;
}): Promise<void> {
  const existing = await notificationRepository.findUnreadFriendRequestNotification(
    params.receiverId,
    params.requestId,
  );
  if (existing) return;

  await createAndDeliver({
    userId: params.receiverId,
    type: "FRIEND_REQUEST",
    title: "Friend request",
    message: `${params.senderName} sent you a friend request.`,
    metadata: {
      requestId: params.requestId,
      senderId: params.senderId,
    },
  });
}

export async function notifyFriendAccepted(params: {
  senderId: string;
  accepterId: string;
  accepterName: string;
  requestId: string;
}): Promise<void> {
  if (params.senderId === params.accepterId) return;

  await createAndDeliver({
    userId: params.senderId,
    type: "FRIEND_ACCEPTED",
    title: "Friend request accepted",
    message: `${params.accepterName} accepted your friend request.`,
    metadata: {
      requestId: params.requestId,
      accepterId: params.accepterId,
    },
  });
}

export async function listNotifications(userId: string, query: ListNotificationsQuery) {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const unreadOnly = query.unreadOnly === true;

  const { items, total } = await notificationRepository.listNotifications(
    userId,
    skip,
    limit,
    unreadOnly,
  );

  return {
    items: items.map(toNotificationDto),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getUnreadCount(userId: string): Promise<number> {
  return notificationRepository.countUnread(userId);
}

export async function markNotificationRead(
  userId: string,
  notificationId: string,
): Promise<NotificationDto> {
  const notification = await notificationRepository.markAsRead(userId, notificationId);
  if (!notification) throw new NotFoundError("Notification not found");

  emitNotificationRead(userId, notificationId);
  return toNotificationDto(notification);
}

export async function markAllNotificationsRead(userId: string): Promise<number> {
  const count = await notificationRepository.markAllAsRead(userId);
  return count;
}
