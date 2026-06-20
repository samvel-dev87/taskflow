import { Router } from "express";
import { authenticate } from "@modules/auth/auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import * as chatController from "./chat.controller";
import {
  conversationIdParamSchema,
  createConversationSchema,
  editMessageSchema,
  listMessagesQuerySchema,
  markReadSchema,
  messageIdParamSchema,
  sendMessageSchema,
} from "./chat.schema";

const router = Router();

router.use(authenticate);

router.get("/conversations", chatController.listConversations);
router.get("/unread-count", chatController.unreadTotal);
router.get("/rtc-config", chatController.rtcConfig);
router.post("/conversations", validate(createConversationSchema), chatController.createConversation);
router.get(
  "/conversations/:id",
  validate(conversationIdParamSchema, "params"),
  chatController.getConversation,
);
router.get(
  "/conversations/:id/messages",
  validate(conversationIdParamSchema, "params"),
  validate(listMessagesQuerySchema, "query"),
  chatController.listMessages,
);
router.post(
  "/conversations/:id/messages",
  validate(conversationIdParamSchema, "params"),
  validate(sendMessageSchema),
  chatController.sendMessage,
);
router.post(
  "/conversations/:id/read",
  validate(conversationIdParamSchema, "params"),
  validate(markReadSchema),
  chatController.markRead,
);
router.patch(
  "/messages/:id",
  validate(messageIdParamSchema, "params"),
  validate(editMessageSchema),
  chatController.editMessage,
);
router.delete(
  "/messages/:id",
  validate(messageIdParamSchema, "params"),
  chatController.deleteMessage,
);

export default router;
