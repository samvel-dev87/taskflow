import { Router } from "express";
import type { Express } from "express";
import { env } from "@config/env";
import healthRoutes from "@modules/health/health.routes";
import authRoutes from "@modules/auth/auth.routes";
import workspaceRoutes from "@modules/workspaces/workspace.routes";
import invitationRoutes from "@modules/invitations/invitation.routes";
import notificationRoutes from "@modules/notifications/notification.routes";
import taskRoutes from "@modules/tasks/task.routes";
import commentRoutes from "@modules/comments/comment.routes";
import attachmentRoutes from "@modules/attachments/attachment.routes";
import userRoutes from "@modules/users/user.routes";
import analyticsRoutes from "@modules/analytics/analytics.routes";
import friendsRoutes from "@modules/friends/friends.routes";
import chatRoutes from "@modules/chat/chat.routes";

export function registerRoutes(app: Express): void {
  const router = Router();

  router.use("/health", healthRoutes);
  router.use("/auth", authRoutes);
  router.use("/workspaces", workspaceRoutes);
  router.use("/invitations", invitationRoutes);
  router.use("/notifications", notificationRoutes);
  router.use("/tasks", taskRoutes);
  router.use("/comments", commentRoutes);
  router.use("/attachments", attachmentRoutes);
  router.use("/users", userRoutes);
  router.use("/analytics", analyticsRoutes);
  router.use("/friends", friendsRoutes);
  router.use("/chat", chatRoutes);

  app.use(env.API_PREFIX, router);
}
