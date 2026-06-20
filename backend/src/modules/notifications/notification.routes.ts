import { z } from "zod";
import { Router } from "express";
import { authenticate } from "@modules/auth/auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import * as notificationController from "./notification.controller";

const router = Router();

router.use(authenticate);

const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  unreadOnly: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

const notificationIdParamSchema = z.object({
  id: z.string().uuid("Invalid notification ID"),
});

router.get("/", validate(listNotificationsQuerySchema, "query"), notificationController.list);
router.get("/unread-count", notificationController.unreadCount);
router.patch("/read-all", notificationController.markAllRead);
router.patch(
  "/:id/read",
  validate(notificationIdParamSchema, "params"),
  notificationController.markRead,
);

export default router;
